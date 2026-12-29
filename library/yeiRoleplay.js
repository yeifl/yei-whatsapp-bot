import { gifToMp4 } from './media/giftConverter.js'
import { getYeiMention, getYeiParticipantName, resolveYeiJid } from './yeiMentions.js'
import { renderYeiCard } from './yeiCard.js'

const REQUEST_HEADERS = {
    'User-Agent': 'LelouchBot/1.0 (WhatsApp Roleplay)',
    'Accept': 'application/json,image/*,video/*,*/*;q=0.8',
}

const NEKOS_BEST_MAP = {
    mad: 'angry',
    celebrate: 'happy',
    cheers: 'happy',
    love: 'handhold',
    bully: 'angry',
}

const NEKOS_BEST_SUPPORTED = new Set([
    'angry', 'baka', 'bite', 'bleh', 'blowkiss', 'blush', 'bonk', 'bored', 'carry',
    'clap', 'confused', 'cry', 'cuddle', 'dance', 'facepalm', 'feed', 'handhold',
    'handshake', 'happy', 'highfive', 'hug', 'kabedon', 'kick', 'kiss', 'lappillow',
    'laugh', 'lurk', 'nod', 'nom', 'nope', 'nya', 'pat', 'peck', 'poke', 'pout',
    'punch', 'run', 'salute', 'shake', 'shocked', 'shoot', 'shrug', 'sip', 'slap',
    'sleep', 'smile', 'smug', 'spin', 'stare', 'tableflip', 'teehee', 'think',
    'thumbsup', 'tickle', 'wag', 'wave', 'wink', 'yawn', 'yeet',
])

function resolveNekosBestCategory({ nekosBest, otaku, waifu, nekos } = {}) {
    for (const raw of [nekosBest, otaku, waifu, nekos]) {
        if (!raw) continue
        const mapped = NEKOS_BEST_MAP[raw] || raw
        if (NEKOS_BEST_SUPPORTED.has(mapped)) return mapped
    }
    return null
}

function buildProviderCandidates(endpoints = {}) {
    const candidates = []
    const nbCat = resolveNekosBestCategory(endpoints)
    if (nbCat) {
        candidates.push({
            name: `nekos.best(${nbCat})`,
            url: `https://nekos.best/api/v2/${encodeURIComponent(nbCat)}`,
            extractUrl: (json) => json?.results?.[0]?.url || json?.url || null,
        })
    }
    if (endpoints.otaku) {
        candidates.push({
            name: `otakugifs(${endpoints.otaku})`,
            url: `https://api.otakugifs.xyz/gif?reaction=${encodeURIComponent(endpoints.otaku)}`,
            extractUrl: (json) => json?.url || null,
        })
    }
    if (endpoints.nekos) {
        candidates.push({
            name: `nekos.life(${endpoints.nekos})`,
            url: `https://nekos.life/api/v2/img/${encodeURIComponent(endpoints.nekos)}`,
            extractUrl: (json) => json?.url || null,
        })
    }
    if (endpoints.waifu) {
        candidates.push({
            name: `waifu.pics(${endpoints.waifu})`,
            url: `https://api.waifu.pics/sfw/${encodeURIComponent(endpoints.waifu)}`,
            extractUrl: (json) => json?.url || null,
        })
    }
    return candidates
}

function bareId(value) {
    return String(value || '').split('@')[0].split(':')[0].replace(/\D/g, '')
}

function isSameUser(a, b) {
    const numA = bareId(a)
    const numB = bareId(b)
    return Boolean(numA && numB && numA === numB)
}

export function resolveRoleplayActor(m) {
    // En chats privados con fromMe=true, m.sender.handler.js puede tomar remoteJid como sender.number.
    // Por eso priorizamos la identidad del propio bot/cuenta cuando fromMe es true.
    const isFromMe = Boolean(m.raw?.key?.fromMe)
    const botRaw = m.bot?.number
        ? `${m.bot.number}@s.whatsapp.net`
        : m.bot?.id
    const rawJid = isFromMe && botRaw
        ? botRaw
        : (m.sender?.number ? `${m.sender.number}@s.whatsapp.net` : m.sender?.id)
    const resolved = resolveYeiJid(m, rawJid) || (rawJid ? String(rawJid) : null)
    const name = m.sender?.name || m.bot?.name || 'Usuario'
    const num = bareId(resolved || rawJid)
    return {
        jid: resolved,
        text: num ? `@${num}` : name,
        name,
    }
}

export function resolveRoleplayTarget(m) {
    const botName = global.config?.name || m.bot?.name || 'Lelouch'
    const botIds = [m.bot?.id, m.bot?.lid, m.bot?.number ? `${m.bot.number}@s.whatsapp.net` : null].filter(Boolean)

    const mentionedJid = m.sender?.mentioned?.[0] || m.quoted?.sender?.id || null
    if (mentionedJid) {
        const isBot = botIds.some((id) => isSameUser(id, mentionedJid))
        if (!isBot) {
            const jid = resolveYeiJid(m, mentionedJid) || String(mentionedJid)
            const name = getYeiParticipantName(m, mentionedJid)
                || (m.quoted?.sender?.id && isSameUser(m.quoted.sender.id, mentionedJid) ? m.quoted.sender.name : '')
                || 'Usuario'
            const mentionInfo = getYeiMention(m, jid, name)
            const num = bareId(mentionInfo.jid || jid)
            return {
                jid: mentionInfo.jid || jid,
                text: num ? `@${num}` : name,
                name,
                isBot: false,
            }
        }
    }

    return {
        jid: null,
        text: `*${botName}*`,
        name: botName,
        isBot: true,
    }
}

/**
 * Obtiene una URL de GIF anime probando nekos.best -> otakugifs -> nekos.life -> waifu.pics.
 */
export async function fetchRoleplayGifUrl(endpoints = {}) {
    const candidates = buildProviderCandidates(endpoints)
    const failures = []

    for (const candidate of candidates) {
        try {
            const res = await fetch(candidate.url, {
                headers: REQUEST_HEADERS,
                signal: AbortSignal.timeout(7000),
            })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const json = await res.json()
            const mediaUrl = candidate.extractUrl(json)
            if (!mediaUrl || new URL(mediaUrl).protocol !== 'https:') {
                throw new Error('Enlace inválido del proveedor.')
            }
            return mediaUrl
        } catch (error) {
            failures.push(`${candidate.name}: ${error.message}`)
        }
    }

    if (failures.length) {
        console.error('[yei-roleplay] No se pudo obtener GIF:', failures.join(' | '))
    }
    return null
}

function isGifBuffer(buffer, contentType = '', url = '') {
    const ct = String(contentType || '').toLowerCase()
    let pathname = ''
    try { pathname = new URL(url).pathname.toLowerCase() } catch {}
    return ct.includes('image/gif')
        || pathname.endsWith('.gif')
        || buffer.subarray(0, 6).toString('ascii').startsWith('GIF8')
}

function getMediaKind(contentType = '', url = '') {
    const ct = String(contentType || '').toLowerCase()
    let pathname = ''
    try { pathname = new URL(url).pathname.toLowerCase() } catch {}
    if (ct.startsWith('video/') || /\.(mp4|webm)$/.test(pathname)) return 'video'
    if (ct.startsWith('image/') || /\.(png|jpe?g|webp)$/.test(pathname)) return 'image'
    return null
}

async function sendFallbackCard(m, sock, { label, title, recipient, body, caption, mentions, accent }) {
    const card = renderYeiCard({
        label: label || 'ROLEPLAY ANIME',
        title: title || m.command || 'ACCIÓN',
        recipient: recipient || '',
        body: body || caption.replace(/\*/g, ''),
        accent: accent || '#b78cff',
    })
    await sock.sendMessage(m.chat.id, {
        image: card,
        caption,
        mentions,
    }, m.raw ? { quoted: m.raw } : {})
}

/**
 * Envía una acción de roleplay estilo Kira:
 * GIF anime convertido a MP4 (libx264/yuv420p) con gifPlayback: true, caption y menciones.
 * Prueba todos los proveedores (API + descarga + conversión) antes de usar tarjeta de respaldo.
 */
export async function sendRoleplayAction(m, sock, options) {
    const {
        gifEndpoints,
        caption,
        mentions = [],
        fallbackLabel = 'ROLEPLAY ANIME',
        fallbackTitle = m.command,
        fallbackRecipient = '',
        fallbackBody = '',
        accent = '#b78cff',
    } = options

    const candidates = buildProviderCandidates(gifEndpoints)
    const errors = []

    for (const candidate of candidates) {
        try {
            const apiRes = await fetch(candidate.url, {
                headers: REQUEST_HEADERS,
                signal: AbortSignal.timeout(7000),
            })
            if (!apiRes.ok) throw new Error(`API HTTP ${apiRes.status}`)
            const json = await apiRes.json()
            const mediaUrl = candidate.extractUrl(json)
            if (!mediaUrl || new URL(mediaUrl).protocol !== 'https:') {
                throw new Error('Enlace inválido del proveedor.')
            }

            const mediaRes = await fetch(mediaUrl, {
                headers: REQUEST_HEADERS,
                signal: AbortSignal.timeout(12000),
            })
            if (!mediaRes.ok) throw new Error(`Descarga HTTP ${mediaRes.status}`)
            const buffer = Buffer.from(await mediaRes.arrayBuffer())
            if (!buffer.length) throw new Error('Archivo vacío del proveedor.')
            if (buffer.length > 10 * 1024 * 1024) throw new Error('El GIF supera el límite de 10 MB.')

            const contentType = mediaRes.headers.get('content-type') || ''
            let media
            let mediaKind
            if (isGifBuffer(buffer, contentType, mediaUrl)) {
                media = await gifToMp4(buffer)
                mediaKind = 'video'
            } else {
                mediaKind = getMediaKind(contentType, mediaUrl)
                if (!mediaKind) throw new Error('Formato multimedia no compatible.')
                media = buffer
            }

            const payload = {
                ...(mediaKind === 'video'
                    ? { video: media, mimetype: 'video/mp4', gifPlayback: true }
                    : { image: media }),
                caption,
                mentions,
            }
            await sock.sendMessage(m.chat.id, payload, m.raw ? { quoted: m.raw } : {})
            return
        } catch (error) {
            errors.push(`${candidate.name}: ${error.message}`)
        }
    }

    if (errors.length) {
        console.error(`[yei-roleplay] Fallaron todos los proveedores para ${m.command}:`, errors.join(' | '))
    }

    await sendFallbackCard(m, sock, {
        label: fallbackLabel,
        title: fallbackTitle,
        recipient: fallbackRecipient,
        body: fallbackBody,
        caption,
        mentions,
        accent,
    })
}
