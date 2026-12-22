import got from 'got'
import { gifToMp4 } from '../../library/media/giftConverter.js'
import { getYeiMention, getYeiParticipantName, resolveYeiJid } from '../../library/yeiMentions.js'
import { renderYeiCard } from '../../library/yeiCard.js'

const ACTIONS = {
    abrazo: ['🤗', 'abraza', 'cuddle'],
    abrazar: ['🫂', 'abraza fuerte', 'hug'],
    apapachar: ['🥹', 'apapacha', 'pat'],
    beso: ['😘', 'besa', 'kiss'],
    cachetada: ['✋💥', 'le da una cachetada juguetona', 'slap'],
    golpear: ['👊🔥', 'golpea en broma', 'punch'],
    pegar: ['🤕💥', 'golpea estilo anime', 'punch'],
    patear: ['🦵💨', 'patea suavemente', 'kick'],
    acariciar: ['🥰', 'acaricia', 'pat'],
    morder: ['😈🦷', 'muerde en broma', 'bite'],
    saludar: ['👋😊', 'saluda', 'wave'],
    bailar: ['💃🕺', 'baila con', 'dance'],
    dormir: ['😴💤', 'se queda dormido junto a', 'sleep'],
    llorar: ['😭', 'llora dramáticamente con', 'cry'],
    enojar: ['😡💢', 'se enoja juguetonamente con', 'angry'],
    reir: ['😂🤣', 'se ríe con', 'laugh'],
    salto: ['🦘✨', 'da un salto de emoción junto a', 'happy'],
    correr: ['🏃‍♂️💨', 'sale corriendo con', 'run'],
    cocinar: ['👨‍🍳🍳', 'prepara algo delicioso para', 'cooking'],
    cantar: ['🎤🎶', 'le canta una serenata a', 'sing'],
    coquetear: ['😉', 'coquetea cariñosamente con', 'wink'],
    seducir: ['😏', 'invita a una cita de forma respetuosa a', 'wink'],
    bailelento: ['💃🕺', 'invita a un baile lento a', 'dance'],
    susurrar: ['🤫', 'le susurra un cumplido a', 'whisper'],
}

const CATEGORY_FALLBACKS = {
    angry: ['slap'],
    cooking: ['eat', 'dance'],
    happy: ['dance'],
    kick: ['yeet'],
    laugh: ['smile'],
    punch: ['slap'],
    run: ['yeet'],
    sing: ['dance', 'smile'],
    sleep: ['cuddle'],
    whisper: ['hug', 'pat'],
}

const GIF_PROVIDERS = [
    (category) => `https://api.otakugifs.xyz/gif?reaction=${encodeURIComponent(category)}`,
    (category) => `https://nekos.life/api/v2/img/${encodeURIComponent(category)}`,
    (category) => `https://api.waifu.pics/sfw/${encodeURIComponent(category)}`,
]

async function getGifUrl(category) {
    const categories = [...new Set([category, ...(CATEGORY_FALLBACKS[category] || [])])]
    const failures = []

    for (const reaction of categories) {
        const results = await Promise.all(GIF_PROVIDERS.map(async (createUrl) => {
            try {
                const response = await got(createUrl(reaction), {
                    timeout: { request: 4000 },
                    retry: { limit: 0 },
                    responseType: 'json',
                })
                const url = response.body?.url
                if (!url || new URL(url).protocol !== 'https:') {
                    throw new Error('El proveedor devolvió un enlace inválido.')
                }
                return { url }
            } catch (error) {
                return { error }
            }
        }))

        const found = results.find((result) => result.url)
        if (found) return found.url
        failures.push(...results.map((result) => result.error).filter(Boolean))
    }

    if (failures.length) {
        console.warn(`[yei-roleplay] No se encontró animación para ${category}:`, failures[0].message)
    }
    return null
}

function getActor(m) {
    const rawJid = m.sender?.number
        ? `${m.sender.number}@s.whatsapp.net`
        : m.sender?.id
    const info = getYeiMention(m, rawJid, m.sender?.name || 'Usuario')
    return { ...info, name: m.sender?.name || info.text }
}

function getTarget(m) {
    const mentionedJid = m.sender?.mentioned?.[0]
    if (mentionedJid) {
        const jid = resolveYeiJid(m, mentionedJid)
        const name = getYeiParticipantName(m, mentionedJid) || 'Usuario'
        return getYeiMention(m, jid || mentionedJid, name)
    }

    const botJid = m.bot?.number
        ? `${m.bot.number}@s.whatsapp.net`
        : m.bot?.id
    const name = m.bot?.name || 'Yei'
    return getYeiMention(m, botJid, name)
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

async function sendVisualFallback(m, sock, action, actor, target, caption, mentions) {
    const card = renderYeiCard({
        label: 'ROLEPLAY ANIME',
        title: m.command,
        recipient: target.name || target.text,
        body: `${action[0]} ${actor.name} ${action[1]} ${target.name || target.text}`,
        accent: '#b78cff',
    })
    await sock.sendMessage(m.chat.id, {
        image: card,
        caption,
        mentions,
    }, m.raw ? { quoted: m.raw } : {})
}

export default {
    command: true,
    usePrefix: true,
    category: 'fun',
    case: Object.keys(ACTIONS),
    description: 'Acciones de roleplay con GIFs animados y tarjetas de respaldo.',
    usage: 'abrazo @usuario',
    script: async (m, { sock }) => {
        await m.react('wait')

        const action = ACTIONS[m.command]
        if (!action) return

        const actor = getActor(m)
        const target = getTarget(m)
        const mentions = [...new Set([actor.jid, target.jid].filter(Boolean))]
        const caption = `${action[0]} ${actor.text} ${action[1]} ${target.text}`
        const gifUrl = await getGifUrl(action[2])

        if (!gifUrl) {
            await sendVisualFallback(m, sock, action, actor, target, caption, mentions)
            await m.react('done')
            return
        }

        let media
        let mediaKind
        try {
            const response = await got(gifUrl, {
                timeout: { request: 8000 },
                retry: { limit: 0 },
                responseType: 'buffer',
            })
            if (!response.body?.length) throw new Error('El proveedor devolvió un archivo vacío.')
            if (response.body.length > 8 * 1024 * 1024) throw new Error('La animación supera el límite de 8 MB.')

            if (isGifResponse(response, gifUrl)) {
                media = await gifToMp4(response.body)
                mediaKind = 'video'
            } else {
                mediaKind = getMediaKind(response, gifUrl)
                if (!mediaKind) throw new Error('El proveedor devolvió un formato multimedia no compatible.')
                media = response.body
            }
        } catch (error) {
            console.warn('[yei-roleplay] No se pudo preparar la animación; usaré una tarjeta:', error.message)
            await sendVisualFallback(m, sock, action, actor, target, caption, mentions)
            await m.react('done')
            return
        }

        const payload = {
            ...(mediaKind === 'video'
                ? { video: media, mimetype: 'video/mp4', gifPlayback: true }
                : { image: media }),
            caption,
            mentions,
        }
        await sock.sendMessage(m.chat.id, payload, m.raw ? { quoted: m.raw } : {})
        await m.react('done')
    }
}
