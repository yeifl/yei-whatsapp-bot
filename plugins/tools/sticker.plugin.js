// ./plugins/tools/sticker.plugin.js
import crypto from 'crypto'
import { Canvas } from '../../library/canvas.js'
import { imageWebp, videoWebp, stickerWebp } from '../../library/media/mediaConverter.js'

const DEFAULTS = { packname: 'Lelouch Bot', author: 'Yei' }

// Límite de duración para stickers animados y con audio: hasta 15 segundos
const AUDIO_STICKER_SECONDS = 15

const AUDIO_TTL = 10 * 60 * 1000
const audioCache = (global.astkCache ??= new Map())

function unwrapMessage(raw) {
    let msg = raw?.message || {}
    for (let i = 0; i < 6; i++) {
        const next = msg.ephemeralMessage?.message
            || msg.viewOnceMessage?.message
            || msg.viewOnceMessageV2?.message
            || msg.viewOnceMessageV2Extension?.message
            || msg.documentWithCaptionMessage?.message
        if (!next) break
        msg = next
    }
    return msg
}

function getDocumentKind(docMsg) {
    if (!docMsg) return null
    const mime = String(docMsg.mimetype || '').toLowerCase()
    const name = String(docMsg.fileName || '').toLowerCase()
    if (mime === 'image/webp' || name.endsWith('.webp')) return 'sticker'
    if (mime.startsWith('video/') || mime === 'image/gif' || /\.(mp4|mov|mkv|webm|avi|gif)$/.test(name)) return 'video'
    if (mime.startsWith('image/') || /\.(png|jpe?g|bmp|tiff?|avif|heic)$/.test(name)) return 'image'
    if (mime.startsWith('audio/') || /\.(mp3|ogg|opus|m4a|wav|aac)$/.test(name)) return 'audio'
    return null
}

async function createFallbackBaseSticker(label = '♪') {
    const canvas = new Canvas(512, 512)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#171923'
    ctx.fillRect(0, 0, 512, 512)
    ctx.fillStyle = '#8b7bff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 180px sans-serif'
    ctx.fillText(label, 256, 256)
    return canvas.toBuffer('image/png')
}

async function textToSticker(text, options) {
    const canvas = new Canvas(512, 512)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#171923'
    ctx.fillRect(0, 0, 512, 512)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 52px sans-serif'

    const words = text.slice(0, 220).split(/\s+/)
    const lines = []
    let line = ''
    for (const word of words) {
        const candidate = line ? `${line} ${word}` : word
        if (ctx.measureText(candidate).width > 440 && line) {
            lines.push(line)
            line = word
        } else {
            line = candidate
        }
    }
    if (line) lines.push(line)

    const visibleLines = lines.slice(0, 6)
    const lineHeight = 62
    const startY = 256 - ((visibleLines.length - 1) * lineHeight) / 2
    visibleLines.forEach((value, index) => ctx.fillText(value, 256, startY + index * lineHeight, 440))

    const png = await canvas.toBuffer('image/png')
    return imageWebp(png, options)
}

const sweepAudioCache = () => {
    const now = Date.now()
    for (const [key, item] of audioCache) if (item.expires < now) audioCache.delete(key)
}

async function getUserStickerOptions(senderId, extra = {}) {
    const dbConfig = await global.db.open('sticker_config')
    dbConfig['@users'] ||= {}
    const userConf = dbConfig['@users'][senderId] || {}
    return {
        packname: userConf.packname ?? DEFAULTS.packname,
        author: userConf.author ?? DEFAULTS.author,
        categories: [],
        ...extra,
    }
}

async function sendVideoWithOptionalAudio(m, sock, videoBuffer, duration, options, still = false) {
    const targetDuration = Math.max(1, Math.min(Number(duration) || AUDIO_STICKER_SECONDS, AUDIO_STICKER_SECONDS))

    let sticker
    if (still) {
        sticker = await imageWebp(videoBuffer, options)
    } else {
        sticker = await videoWebp(videoBuffer, { ...options, seconds: targetDuration })
    }

    if (!sticker?.length) {
        sticker = await imageWebp(videoBuffer, options)
    }

    // Intentar enviar como sticker con audio (hasta 15s); si el video no tiene audio o falla,
    // enviar silenciosamente como sticker animado normal sin mostrar error.
    try {
        await sock.sendMessage(m.chat.id, {
            audioSticker: {
                audio: videoBuffer,
                sticker,
                maxSeconds: targetDuration,
            },
        })
        return true
    } catch (error) {
        console.warn('[sticker] No se pudo adjuntar audio; enviando sticker normal:', error.message)
        await sock.sendMessage(m.chat.id, { sticker }, { quoted: m.raw })
        return false
    }
}

async function videoAudioSticker(m, sock, raw, still = false) {
    try {
        await m.react('wait')
        const msg = unwrapMessage(raw)
        const seconds = Number(msg.videoMessage?.seconds || 0)
        const duration = Math.min(seconds || AUDIO_STICKER_SECONDS, AUDIO_STICKER_SECONDS)

        const video = await sock.downloadMedia(raw)
        if (!video?.length) {
            await m.react('error')
            return m.reply('ⓘ No pude descargar el video. Intenta enviarlo o citarlo de nuevo.')
        }

        const options = await getUserStickerOptions(m.sender.id, { seconds: duration })
        await sendVideoWithOptionalAudio(m, sock, video, duration, options, still)
        await m.react('done')
    } catch (e) {
        console.error('[sticker videoAudioSticker]', e)
        await m.react('error')
        await m.reply('ⓘ No pude procesar ese archivo en este momento. Intenta con otro video o imagen.')
    }
}

async function audioSticker(m, sock) {
    sweepAudioCache()
    const userKey = m.sender.id

    if (m.args[1]?.toLowerCase() === 'save') {
        const quotedRaw = m.quoted ? (m.quoted.raw || m.quoted) : null
        const quotedMsg = unwrapMessage(quotedRaw)
        const docKind = getDocumentKind(quotedMsg.documentMessage)
        const valid = quotedMsg.stickerMessage || quotedMsg.imageMessage || docKind === 'image' || docKind === 'sticker'
        if (!valid) {
            return m.reply('Cita un sticker o una imagen con `!sticker audio save`.')
        }
        const buffer = await sock.downloadMedia(quotedRaw)
        if (!buffer?.length) return m.reply('ⓘ No pude descargar el sticker o la imagen.')

        audioCache.set(userKey, { buffer, expires: Date.now() + AUDIO_TTL })
        return m.reply('Sticker guardado ✓ Ahora cita un audio o video con `!sticker audio` (vence en 10 min).')
    }

    const quotedRaw = m.quoted ? (m.quoted.raw || m.quoted) : null
    const quotedMsg = unwrapMessage(quotedRaw)
    const ownMsg = unwrapMessage(m.raw)

    const quotedDocKind = getDocumentKind(quotedMsg.documentMessage)
    const ownDocKind = getDocumentKind(ownMsg.documentMessage)

    const videoRaw = (quotedMsg.videoMessage || quotedDocKind === 'video')
        ? quotedRaw
        : ((ownMsg.videoMessage || ownDocKind === 'video') ? m.raw : null)

    if (videoRaw) {
        const still = ['foto', 'img', 'static'].includes(m.args[1]?.toLowerCase())
        return videoAudioSticker(m, sock, videoRaw, still)
    }

    const isAudioQuoted = Boolean(quotedMsg.audioMessage || quotedDocKind === 'audio')
    if (!isAudioQuoted) {
        return m.reply('Cita un *video*, *GIF* o *audio* con `!sticker audio` (máx. 15 segundos).\nTambién puedes guardar una base con `!sticker audio save` citando una imagen o sticker.')
    }

    try {
        await m.react('wait')

        const audio = await sock.downloadMedia(quotedRaw)
        if (!audio?.length) {
            await m.react('error')
            return m.reply('ⓘ No pude descargar el audio.')
        }

        const saved = audioCache.get(userKey)
        let sticker = null

        if (ownMsg.imageMessage || ownDocKind === 'image') {
            sticker = await sock.downloadMedia(m.raw).catch(() => null)
        }
        if (!sticker && saved?.buffer) {
            sticker = saved.buffer
        }
        if (!sticker) {
            sticker = await sock.profilePictureUrl(m.bot.id, 'image').catch(() => null)
        }
        if (!sticker) {
            sticker = await createFallbackBaseSticker('♪')
        }

        const seconds = Number(quotedMsg.audioMessage?.seconds || 0)
        const duration = Math.min(seconds || AUDIO_STICKER_SECONDS, AUDIO_STICKER_SECONDS)

        try {
            await sock.sendMessage(m.chat.id, {
                audioSticker: {
                    audio,
                    sticker,
                    maxSeconds: duration,
                },
            })
        } catch (err) {
            console.warn('[sticker audio] Falló audioSticker; enviando sticker base:', err.message)
            const options = await getUserStickerOptions(userKey)
            const fallbackWebp = await imageWebp(
                Buffer.isBuffer(sticker) ? sticker : await createFallbackBaseSticker('♪'),
                options
            )
            await sock.sendMessage(m.chat.id, { sticker: fallbackWebp }, { quoted: m.raw })
        }

        if (saved && sticker === saved.buffer) audioCache.delete(userKey)
        await m.react('done')
    } catch (e) {
        console.error('[sticker audioSticker]', e)
        await m.react('error')
        await m.reply('ⓘ No pude procesar ese audio en este momento.')
    }
}

function isWebP(buffer) {
    return buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
}

function isAnimatedWebP(buffer) {
    if (!isWebP(buffer)) return false
    let offset = 12
    while (offset < buffer.length - 8) {
        const chunk = buffer.toString('ascii', offset, offset + 4)
        const size = buffer.readUInt32LE(offset + 4)
        if (chunk === 'VP8X' && (buffer[offset + 8] & 0x02)) return true
        if (chunk === 'ANIM' || chunk === 'ANMF') return true
        offset += 8 + size + (size % 2)
    }
    return false
}

function classifySticker(buffer, isLottie = false) {
    if (isLottie) {
        return { ext: 'json', mimetype: 'application/json', isAnimated: true, isLottie: true }
    }
    return { ext: 'webp', mimetype: 'image/webp', isAnimated: isAnimatedWebP(buffer), isLottie: false }
}

export default {
    command: true, usePrefix: true,
    case: ['sticker', 's', 'wm', 'take', 'tspk', 'addtspk', 'deltspk', 'packsticker'],
    description: 'Convierte imágenes, videos, GIFs, documentos, audios o texto en sticker (con audio hasta 15 s).',
    category: 'herramientas',
    usage: [
        's ‹imagen/video/gif/documento›',
        'sticker ‹texto›',
        's audio (citando video o audio, máx. 15 s)',
        's audio foto (citando video: sticker estático con su audio)',
        's audio save (citando imagen o sticker)',
        's set ‹pack›|‹autor›',
        's set reset',
        'wm ‹pack›|‹autor›',
        'take ‹pack›|‹autor›',
        'addtspk (citando sticker)',
        'deltspk (citando sticker)',
        'tspk'
    ],
    script: async (m, { sock }) => {
        const sub = ['sticker', 's'].includes(m.command) ? m.args[0]?.toLowerCase() : ''

        if (sub === 'audio') return audioSticker(m, sock)

        const dbConfig = await global.db.open('sticker_config')
        dbConfig['@users'] ||= {}
        const userConf = dbConfig['@users'][m.sender.id] || {}

        let packname = userConf.packname ?? DEFAULTS.packname
        let author = userConf.author ?? DEFAULTS.author

        if (sub === 'texto') {
            const text = (m.args || []).slice(1).join(' ').trim()
            if (!text) return m.reply('ⓘ Escribe el texto. Ejemplo: `!sticker texto Hola grupo`')
            await m.react('wait')
            try {
                const sticker = await textToSticker(text, { packname, author, categories: ['✨'] })
                await sock.sendMessage(m.chat.id, { sticker }, { quoted: m.raw })
                await m.react('done')
            } catch (error) {
                console.error('[sticker texto] Error creando sticker:', error)
                await m.react('error')
                return m.reply('ⓘ No pude crear el sticker de texto.')
            }
            return
        }

        if (sub === 'set') {
            const setText = m.text.trim().replace(/^set\b\s*/i, '')
            if (setText.toLowerCase() === 'reset') {
                delete dbConfig['@users'][m.sender.id]
                return m.reply(`✓ *Configuración restaurada*\n- Pack: ${DEFAULTS.packname}\n- Autor: ${DEFAULTS.author}`)
            }

            if (!setText.includes('|')) {
                return m.reply(
                    `╭○ *Configuración de Stickers*\n` +
                    `╵ ✧ Pack: ${userConf.packname !== undefined ? `"${userConf.packname}"` : `${DEFAULTS.packname} (Por defecto)`}\n` +
                    `╵ ✦ Autor: ${userConf.author !== undefined ? `"${userConf.author}"` : `${DEFAULTS.author} (Por defecto)`}\n` +
                    `╰╶╴──────╶╴─╶╴◯\n\n` +
                    `ⓘ Para cambiar usa: *!sticker set Pack | Autor*\n` +
                    `ⓘ Para dejar uno vacío: *!sticker set | Autor* o *!sticker set Pack |*\n` +
                    `ⓘ Para reiniciar: *!sticker set reset*`
                )
            }

            const [p, a] = setText.split('|').map(s => s.trim())
            dbConfig['@users'][m.sender.id] = { packname: p ?? '', author: a ?? '' }
            return m.reply(`✓ *Metadatos actualizados*\n- Pack: ${p ?? ''}\n- Autor: ${a ?? ''}`)
        }

        const dbPacks = await global.db.open('@stickerPacks')
        dbPacks[m.sender.id] ||= []
        const packList = dbPacks[m.sender.id]

        if (m.command === 'tspk' || m.command === 'packsticker') {
            if (!packList.length) {
                return m.reply('ⓘ El pack está vacío. Agrega stickers respondiendo a uno con `!addtspk`.')
            }

            await m.react('wait')
            try {
                await sock.sendStickerPack(m.chat.id, {
                    name: packname,
                    publisher: author,
                    stickers: packList
                }, { quoted: m.raw })
                return await m.react('done')
            } catch (e) {
                console.error('[sticker tspk]', e)
                await m.react('error')
                return m.reply('ⓘ No pude generar el pack en este momento.')
            }
        }

        if (m.command === 'addtspk') {
            const targetRaw = (m.quoted && (m.quoted.raw || m.quoted)) || m.raw
            const targetMsg = unwrapMessage(targetRaw)

            if (!targetMsg.stickerMessage) {
                return m.reply('ⓘ Responde a un sticker para agregarlo a tu pack.')
            }

            await m.react('wait')
            const buffer = await sock.downloadMedia(targetRaw)
            if (!buffer?.length) {
                await m.react('error')
                return m.reply('ⓘ No se pudo descargar el sticker.')
            }

            const shaHex = crypto.createHash('sha256').update(buffer).digest('hex')
            if (packList.some(v => v.sha256 === shaHex)) {
                await m.react('error')
                return m.reply('ⓘ Este sticker ya está en tu pack.')
            }

            const classification = classifySticker(buffer, targetMsg.stickerMessage?.isLottie)
            packList.push({
                sha256: shaHex,
                buffer: buffer.toString('base64'),
                ...classification
            })

            await m.react('done')
            const label = classification.isLottie ? 'lottie' : classification.isAnimated ? 'animado' : 'estático'
            return m.reply(`✓ Sticker ${label} agregado. Total: ${packList.length} en tu pack.`)
        }

        if (m.command === 'deltspk') {
            const targetRaw = (m.quoted && (m.quoted.raw || m.quoted)) || m.raw
            const targetMsg = unwrapMessage(targetRaw)

            if (!targetMsg.stickerMessage) {
                return m.reply('ⓘ Responde a un sticker para eliminarlo de tu pack.')
            }

            await m.react('wait')
            const buffer = await sock.downloadMedia(targetRaw)
            if (!buffer?.length) {
                await m.react('error')
                return m.reply('ⓘ No se pudo descargar el sticker.')
            }

            const shaHex = crypto.createHash('sha256').update(buffer).digest('hex')
            const idx = packList.findIndex(v => v.sha256 === shaHex)
            if (idx === -1) {
                await m.react('error')
                return m.reply('ⓘ El sticker no existe en tu pack.')
            }

            packList.splice(idx, 1)
            await m.react('done')
            return m.reply(`✓ Sticker eliminado. Quedan ${packList.length} en tu pack.`)
        }

        if (['wm', 'take'].includes(m.command) && m.text) {
            if (m.text.includes('|')) {
                const [p, a] = m.text.split('|').map(s => s.trim())
                packname = p ?? ''
                author = a ?? ''
            } else {
                packname = m.text.trim()
                author = ''
            }
        }

        await m.react('wait')

        try {
            const targetRaw = (m.quoted && (m.quoted.raw || m.quoted)) || m.raw
            const targetMsg = unwrapMessage(targetRaw)

            const docKind = getDocumentKind(targetMsg.documentMessage)
            const isImage = Boolean(targetMsg.imageMessage || docKind === 'image')
            const isVideo = Boolean(targetMsg.videoMessage || docKind === 'video')
            const isSticker = Boolean(targetMsg.stickerMessage || docKind === 'sticker')
            const isAudio = Boolean(targetMsg.audioMessage || docKind === 'audio')

            // Si responde a un audio con !s o !sticker, crear sticker con audio directamente (hasta 15 s)
            if (isAudio && ['sticker', 's'].includes(m.command)) {
                return audioSticker(m, sock)
            }

            // Si no hay multimedia pero escribió texto (ej: !sticker Hola), crear sticker de texto automáticamente
            if (!isImage && !isVideo && !isSticker) {
                const freeText = ['sticker', 's'].includes(m.command) ? (m.args || []).join(' ').trim() : ''
                if (freeText) {
                    const sticker = await textToSticker(freeText, { packname, author, categories: ['✨'] })
                    await sock.sendMessage(m.chat.id, { sticker }, { quoted: m.raw })
                    await m.react('done')
                    return
                }
                await m.react('error')
                return m.reply('ⓘ Envía o responde a una *imagen*, *video*, *GIF*, *documento*, *sticker*, *audio*, o escribe texto (`!sticker Hola`).')
            }

            const mediaBuffer = await sock.downloadMedia(targetRaw)
            if (!mediaBuffer?.length) {
                await m.react('error')
                return m.reply('ⓘ No pude descargar el archivo. Intenta enviarlo o citarlo de nuevo.')
            }

            const options = { packname, author, categories: [] }
            let finalSticker = null

            if (isImage) {
                finalSticker = await imageWebp(mediaBuffer, options)
            } else if (isVideo) {
                const duration = Number(targetMsg.videoMessage?.seconds || 0)
                // Si el video dura más de 15 s, se recorta automáticamente a 15 s sin mostrar error
                const stickerDuration = Math.min(duration || AUDIO_STICKER_SECONDS, AUDIO_STICKER_SECONDS)
                await sendVideoWithOptionalAudio(m, sock, mediaBuffer, stickerDuration, options, false)
                await m.react('done')
                return
            } else if (isSticker) {
                finalSticker = await stickerWebp(mediaBuffer, options)
            }

            if (!finalSticker?.length) {
                finalSticker = await imageWebp(mediaBuffer, options)
            }

            await sock.sendMessage(m.chat.id, {
                sticker: finalSticker
            }, { quoted: m.raw })

            await m.react('done')
        } catch (e) {
            console.error('[sticker] Error al crear sticker:', e)
            await m.react('error')
            await m.reply('ⓘ No pude convertir ese archivo a sticker. Intenta con otra imagen, video o GIF.')
        }
    }
}
