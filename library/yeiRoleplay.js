import got from 'got'
import { gifToMp4 } from './media/giftConverter.js'
import { getYeiMention, getYeiParticipantName, resolveYeiJid } from './yeiMentions.js'
import { renderYeiCard } from './yeiCard.js'

const PROVIDER_BUILDERS = {
    otaku: (cat) => `https://api.otakugifs.xyz/gif?reaction=${encodeURIComponent(cat)}`,
    nekos: (cat) => `https://nekos.life/api/v2/img/${encodeURIComponent(cat)}`,
    waifu: (cat) => `https://api.waifu.pics/sfw/${encodeURIComponent(cat)}`,
}

// Prioridad: otakugifs -> nekos.life -> waifu.pics (waifu.pics puede fallar o tardar en algunos entornos)
const DEFAULT_PROVIDER_ORDER = ['otaku', 'nekos', 'waifu']

function bareId(value) {
    return String(value || '').split('@')[0].split(':')[0].replace(/\D/g, '')
}

function isSameUser(a, b) {
    const numA = bareId(a)
    const numB = bareId(b)
    return Boolean(numA && numB && numA === numB)
}

export function resolveRoleplayActor(m) {
    const rawJid = m.sender?.number
        ? `${m.sender.number}@s.whatsapp.net`
        : m.sender?.id
    const resolved = resolveYeiJid(m, rawJid) || (rawJid ? String(rawJid) : null)
    const name = m.sender?.name || 'Usuario'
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
 * Obtiene una URL de GIF anime usando los endpoints exactos por proveedor (estilo Kira).
 */
export async function fetchRoleplayGifUrl({ otaku, nekos, waifu } = {}) {
    const endpoints = { otaku, nekos, waifu }
    const failures = []

    for (const provider of DEFAULT_PROVIDER_ORDER) {
        const category = endpoints[provider]
        if (!category) continue
        const buildUrl = PROVIDER_BUILDERS[provider]
        try {
            const response = await got(buildUrl(category), {
                timeout: { request: 5000 },
                retry: { limit: 0 },
                responseType: 'json',
            })
            const url = response.body?.url
            if (!url || new URL(url).protocol !== 'https:') {
                throw new Error('Enlace inválido del proveedor.')
            }
            return url
        } catch (error) {
            failures.push(`${provider}(${category}): ${error.message}`)
        }
    }

    if (failures.length) {
        console.warn('[yei-roleplay] No se pudo obtener GIF:', failures.join(' | '))
    }
    return null
}

function isGifResponse(response, url) {
    const contentType = String(response.headers['content-type'] || '').toLowerCase()
    const pathname = new URL(url).pathname.toLowerCase()
    return contentType.includes('image/gif')
        || pathname.endsWith('.gif')
        || response.body.toString('ascii', 0, 6).startsWith('GIF8')
}

function getMediaKind(response, url) {
    const contentType = String(response.headers['content-type'] || '').toLowerCase()
    const pathname = new URL(url).pathname.toLowerCase()
    if (contentType.startsWith('video/') || /\.(mp4|webm)$/.test(pathname)) return 'video'
    if (contentType.startsWith('image/') || /\.(png|jpe?g|webp)$/.test(pathname)) return 'image'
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
 * GIF anime convertido a MP4 con gifPlayback: true, caption y menciones.
 * Si falla el GIF o FFmpeg, envía una tarjeta visual de respaldo.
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

    const gifUrl = await fetchRoleplayGifUrl(gifEndpoints)
    if (!gifUrl) {
        return sendFallbackCard(m, sock, {
            label: fallbackLabel,
            title: fallbackTitle,
            recipient: fallbackRecipient,
            body: fallbackBody,
            caption,
            mentions,
            accent,
        })
    }

    try {
        const response = await got(gifUrl, {
            timeout: { request: 10000 },
            retry: { limit: 0 },
            responseType: 'buffer',
        })
        if (!response.body?.length) throw new Error('Archivo vacío del proveedor.')
        if (response.body.length > 8 * 1024 * 1024) throw new Error('El GIF supera el límite de 8 MB.')

        let media
        let mediaKind
        if (isGifResponse(response, gifUrl)) {
            media = await gifToMp4(response.body)
            mediaKind = 'video'
        } else {
            mediaKind = getMediaKind(response, gifUrl)
            if (!mediaKind) throw new Error('Formato multimedia no compatible.')
            media = response.body
        }

        const payload = {
            ...(mediaKind === 'video'
                ? { video: media, mimetype: 'video/mp4', gifPlayback: true }
                : { image: media }),
            caption,
            mentions,
        }
        await sock.sendMessage(m.chat.id, payload, m.raw ? { quoted: m.raw } : {})
    } catch (error) {
        console.warn('[yei-roleplay] No se pudo enviar el GIF, enviando tarjeta:', error.message)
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
}
