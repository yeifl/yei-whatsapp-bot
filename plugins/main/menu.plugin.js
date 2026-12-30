import path from 'path'
import { Canvas } from '../../library/canvas.js'
import { countTotalCommands, inspectPlugins } from '../../library/pluginInspector.js'
import { getYeiProfile } from '../../library/yeiProfile.js'

const SECTION_GROUPS = [
    { id: 'general', emoji: '🌟', title: 'General', aliases: ['general', 'main', 'basicos', 'inicio'], categories: ['main'] },
    { id: 'fun', emoji: '🎮', title: 'Diversión y Juegos', aliases: ['fun', 'juegos', 'diversion', 'funny'], categories: ['fun', 'funny'] },
    { id: 'roleplay', emoji: '💞', title: 'Roleplay Anime', aliases: ['roleplay', 'rp', 'anime', 'acciones'], pluginFiles: ['yei-roleplay.plugin.js'] },
    { id: 'economia', emoji: '🪙', title: 'Economía y Perfil', aliases: ['economia', 'eco', 'perfil', 'tienda'], pluginFiles: ['yei-economy.plugin.js'] },
    { id: 'grupos', emoji: '👥', title: 'Grupos', aliases: ['grupo', 'grupos', 'group', 'adm', 'admin'], categories: ['grupo', 'group', 'adm'] },
    { id: 'herramientas', emoji: '🧰', title: 'Herramientas y Stickers', aliases: ['herramientas', 'tools', 'sticker', 'stickers'], categories: ['herramientas', 'tools'] },
    { id: 'descargas', emoji: '📥', title: 'Descargas', aliases: ['descargas', 'descarga', 'downloader', 'download', 'dl'], categories: ['downloader', 'download'] },
    { id: 'owner', emoji: '🛡️', title: 'Owner / Admin Bot', aliases: ['owner', 'creador', 'dueño', 'dueno', 'root'], categories: ['owner'] },
]

const COMMAND_EMOJIS = {
    menu: '📜', help: '📜', ayuda: '📜', comandos: '📜', guia: '📖', ping: '⚡', info: '📊', script: '💻', creador: '👑',
    subbot: '🤖', set: '⚙️', bienvenida: '👋', antilink: '🚫', reportar: '📨', invite: '🔗',
    perfil: '🪪', daily: '🎁', apostar: '🎲', robar: '🥷', tienda: '🛒', comprar: '💎', casarse: '💍', divorciarse: '💔',
    '8ball': '🎱', verdad: '🟢', reto: '🔥', vdr: '🎲', vdhot: '💗', ship: '💘', gay: '🌈', chiste: '😂', piropo: '✨', doxeo: '🕵️',
    ruleta: '🎰', ppt: '✊', trivia: '🧠', adivina: '🔢', top: '🏆',
    beso: '😘', abrazo: '🤗', abrazar: '🫂', cachetada: '✋', apapachar: '🥹', acariciar: '🥰',
    golpear: '👊', pegar: '🤕', patear: '🦵', morder: '😈', saludar: '👋', bailar: '💃', bailelento: '🕺',
    dormir: '😴', llorar: '😭', enojar: '😡', reir: '🤣', salto: '🦘', correr: '🏃', cocinar: '👨‍🍳',
    cantar: '🎤', coquetear: '😉', seducir: '😏', susurrar: '🤫',
    s: '🎨', sticker: '🎨', wm: '🏷️', take: '🏷️', tspk: '📦', addtspk: '➕', deltspk: '➖',
    toimg: '🖼️', tomedia: '🖼️', tomp3: '🎧', tomp4: '🎬', togif: '🎞️', video: '📹', clip: '✂️',
    tourl: '🌐', get: '🔎', traducir: '🌍', whatmusic: '🎵', whois: '👤', vv: '👁️', antiviewonce: '🛡️', plugin: '🧩',
    play: '🎶', ytmp3: '🎧', ytmp4: '📺', tiktok: '📱', instagram: '📸', facebook: '📘', spotify: '🟢', apk: '📦',
    todos: '📣', hidetag: '👻', notificar: '🔔', kick: '👢', promote: '⬆️', demote: '⬇️', grupo: '🔐',
    fantasmas: '💀', rules: '📋', setpp: '🖼️', tema: '🎨', etiqueta: '🏷️',
    ban: '⛔', unban: '✅', owner: '👑', deowner: '➖', botconfig: '🛠️', publico: '🌐', privado: '🔒',
}

function getGreeting() {
    let hour = new Date().getHours()
    try {
        hour = Number(new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Bogota',
            hour: '2-digit',
            hour12: false,
        }).format(new Date())) % 24
    } catch {}
    if (hour >= 5 && hour < 12) return { text: 'Buenos días', emoji: '☀️' }
    if (hour >= 12 && hour < 19) return { text: 'Buenas tardes', emoji: '🌤️' }
    return { text: 'Buenas noches', emoji: '🌙' }
}

function roundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, radius)
    else ctx.rect(x, y, width, height)
}

function truncate(text, maxLength) {
    const value = String(text || '')
    return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value
}

function formatActiveTime(seconds) {
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (days) return `${days}d ${hours}h`
    if (hours) return `${hours}h ${minutes}m`
    return `${Math.max(1, minutes)}m`
}

function drawStat(ctx, x, width, title, value, accent) {
    roundedRect(ctx, x, 355, width, 128, 20)
    ctx.fillStyle = 'rgba(255,255,255,0.065)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = accent
    roundedRect(ctx, x + 18, 379, 5, 78, 3)
    ctx.fill()
    ctx.textAlign = 'left'
    ctx.fillStyle = '#a8b3cf'
    ctx.font = '600 18px sans-serif'
    ctx.fillText(title.toUpperCase(), x + 36, 405)
    ctx.fillStyle = '#f8faff'
    ctx.font = 'bold 34px sans-serif'
    ctx.fillText(value, x + 36, 452)
}

function createMenuCard({ name, role, commandCount, categoryCount, uptime, level, greeting }) {
    const width = 1040
    const height = 560
    const canvas = new Canvas(width, height)
    const ctx = canvas.getContext('2d')

    const background = ctx.createLinearGradient(0, 0, width, height)
    background.addColorStop(0, '#090913')
    background.addColorStop(0.48, '#17112b')
    background.addColorStop(1, '#220f24')
    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)

    const glowA = ctx.createRadialGradient(840, 95, 10, 840, 95, 420)
    glowA.addColorStop(0, 'rgba(167, 139, 250, 0.30)')
    glowA.addColorStop(1, 'rgba(167, 139, 250, 0)')
    ctx.fillStyle = glowA
    ctx.fillRect(360, 0, 680, 560)

    const glowB = ctx.createRadialGradient(140, 480, 10, 140, 480, 320)
    glowB.addColorStop(0, 'rgba(244, 63, 94, 0.22)')
    glowB.addColorStop(1, 'rgba(244, 63, 94, 0)')
    ctx.fillStyle = glowB
    ctx.fillRect(0, 200, 500, 360)

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)'
    ctx.lineWidth = 1
    for (let x = 36; x < width; x += 42) {
        for (let y = 30; y < height; y += 42) {
            ctx.beginPath()
            ctx.arc(x, y, 1.3, 0, Math.PI * 2)
            ctx.stroke()
        }
    }

    roundedRect(ctx, 28, 26, width - 56, height - 52, 28)
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.25)'
    ctx.lineWidth = 2
    ctx.stroke()

    const accent = ctx.createLinearGradient(74, 0, 520, 0)
    accent.addColorStop(0, '#c084fc')
    accent.addColorStop(0.55, '#f472b6')
    accent.addColorStop(1, '#38bdf8')
    ctx.textAlign = 'left'
    ctx.fillStyle = accent
    ctx.font = 'bold 19px sans-serif'
    ctx.fillText('LELOUCH BOT  /  MENÚ DINÁMICO', 74, 88)

    ctx.fillStyle = '#f8faff'
    ctx.font = 'bold 70px sans-serif'
    ctx.fillText(`${greeting},`, 74, 192)
    ctx.fillStyle = accent
    ctx.font = 'bold 74px sans-serif'
    ctx.fillText(truncate(name, 19), 74, 274)

    ctx.fillStyle = '#cbd5e1'
    ctx.font = '24px sans-serif'
    ctx.fillText(`Rango: ${role}  •  Usa !menu <categoría> para filtrar`, 76, 322)

    roundedRect(ctx, 796, 62, 168, 46, 23)
    ctx.fillStyle = 'rgba(52, 211, 153, 0.14)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.38)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(824, 85, 6.5, 0, Math.PI * 2)
    ctx.fillStyle = '#34d399'
    ctx.fill()
    ctx.fillStyle = '#bbf7d0'
    ctx.font = 'bold 17px sans-serif'
    ctx.fillText('EN LÍNEA', 842, 91)

    drawStat(ctx, 72, 214, 'Comandos', String(commandCount), '#c084fc')
    drawStat(ctx, 302, 214, 'Categorías', String(categoryCount), '#38bdf8')
    drawStat(ctx, 532, 214, 'Activo', uptime, '#f472b6')
    drawStat(ctx, 762, 206, 'Tu Nivel', `Nv. ${level}`, '#fbbf24')

    ctx.fillStyle = '#a8b3cf'
    ctx.font = '20px sans-serif'
    ctx.fillText('Prefijo:', 76, 518)
    roundedRect(ctx, 152, 490, 56, 40, 12)
    ctx.fillStyle = 'rgba(192, 132, 252, 0.22)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)'
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText('!', 175, 519)

    ctx.fillStyle = '#94a3b8'
    ctx.font = '19px sans-serif'
    ctx.fillText('!menu roleplay  •  !menu herramientas  •  !menu descargas  •  !menu fun', 232, 518)

    return canvas.toBuffer('image/jpeg', 88)
}

function getEmojiForCommand(entry) {
    const clean = String(entry || '').trim().split(/\s+/)[0].toLowerCase()
    return COMMAND_EMOJIS[clean] || '▸'
}

function getSectionRows(plugins, group) {
    const rows = []
    const seen = new Set()
    const prefix = global.config?.prefixes?.[0] || '!'
    const excludedFiles = new Set(
        SECTION_GROUPS.flatMap((g) => g.pluginFiles || [])
    )

    for (const plugin of plugins) {
        const baseName = path.basename(plugin.file || plugin.path || '')
        const isExplicit = Boolean(group.pluginFiles?.includes(baseName))

        if (!isExplicit && excludedFiles.has(baseName)) continue

        const legacyCategories = plugin.legacyCategory || []
        const legacyUsage = plugin.legacyUsage || []

        let entries = []
        if (isExplicit) {
            entries = legacyUsage.length ? legacyUsage : (plugin.case || [])
        } else if (group.categories?.length) {
            entries = plugin.list?.length
                ? plugin.list.filter((item) => group.categories.includes(item.category) || group.categories.includes(item.cat))
                    .map((item) => item.usage || item.text || item.cmd)
                : legacyCategories
                    .filter((category) => group.categories.includes(category))
                    .flatMap(() => legacyUsage.length ? legacyUsage : plugin.case)
        }

        for (const entry of entries) {
            if (!entry) continue
            const commandText = `${plugin.usePrefix ? prefix : ''}${entry}`
            if (seen.has(commandText)) continue
            seen.add(commandText)
            rows.push(`│ ${getEmojiForCommand(entry)} \`${commandText}\``)
        }
    }
    return rows
}

function getSections(plugins) {
    const sections = SECTION_GROUPS.map((group) => ({
        ...group,
        rows: getSectionRows(plugins, group),
    })).filter((section) => section.rows.length)

    return sections
}

function formatSectionBlock(section) {
    return [
        `╭── ${section.emoji} *${section.title.toUpperCase()}* (${section.rows.length})`,
        ...section.rows,
        `╰─────────────────✦`,
    ].join('\n')
}

function splitMenuMessage(text, maxLength = 3400) {
    const chunks = []
    let current = ''
    for (const line of text.split('\n')) {
        const next = current ? `${current}\n${line}` : line
        if (next.length > maxLength && current) {
            chunks.push(current)
            current = line
        } else {
            current = next
        }
    }
    if (current) chunks.push(current)
    return chunks
}

export default {
    command: true,
    usePrefix: true,
    case: ['menu', 'help', 'ayuda', 'comandos'],
    description: 'Muestra un menú dinámico con panel visual, emojis y filtro por categoría.',
    category: 'main',
    usage: ['menu', 'menu <categoría>'],
    script: async (m, { sock }) => {
        await m.react('wait')
        try {
            const inspection = await inspectPlugins(path.join(process.cwd(), 'plugins'), { includeNonPrefixed: true })
            const sections = getSections(inspection.items)
            const totalCommands = countTotalCommands(inspection.items)
            const query = String(m.args?.[0] || '').trim().toLowerCase()

            const role = m.sender.role('root') ? 'Root 👑'
                : m.sender.role('owner') ? 'Owner 👑'
                : m.sender.role('admin') ? 'Admin ⭐'
                : 'Usuario ✨'
            const rolePlain = m.sender.role('root') ? 'Root'
                : m.sender.role('owner') ? 'Owner'
                : m.sender.role('admin') ? 'Admin'
                : 'Usuario'

            const greeting = getGreeting()
            const uptime = formatActiveTime(process.uptime())
            const ramMb = Math.round(process.memoryUsage().rss / (1024 * 1024))
            const userName = m.sender?.name || m.sender?.number || 'Usuario'

            let profile = { level: 1, coins: 50, xp: 0 }
            try {
                if (m.sender?.id) profile = await getYeiProfile(m.sender.id)
            } catch {}

            // Si el usuario pidió una categoría específica: ej. !menu roleplay
            if (query && !['all', 'todo', 'todos', 'completo'].includes(query)) {
                const matched = sections.find((s) =>
                    s.id === query
                    || s.title.toLowerCase().includes(query)
                    || (s.aliases || []).includes(query)
                )
                if (matched) {
                    const text = [
                        `${greeting.emoji} *${greeting.text}, ${userName}*`,
                        '',
                        formatSectionBlock(matched),
                        '',
                        `💡 _Escribe \`!menu\` para ver el catálogo completo._`,
                    ].join('\n')
                    await sock.sendMessage(m.chat.id, { text }, { quoted: m.raw })
                    await m.react('done')
                    return
                }
            }

            // Tarjeta visual (si falla Canvas, seguimos con el menú de texto sin errores)
            try {
                const card = createMenuCard({
                    name: userName,
                    role: rolePlain,
                    commandCount: totalCommands,
                    categoryCount: sections.length,
                    uptime,
                    level: profile.level || 1,
                    greeting: greeting.text,
                })
                await sock.sendMessage(m.chat.id, {
                    image: card,
                    caption: [
                        `╔═══ ✦ *LELOUCH BOT* ✦ ═══╗`,
                        `${greeting.emoji} *${greeting.text}, ${userName}*`,
                        `🎭 *Rango:* ${role}`,
                        `⭐ *Nivel:* ${profile.level || 1}  •  🪙 *Monedas:* ${profile.coins ?? 50}`,
                        `⏱️ *Activo:* ${uptime}  •  💾 *RAM:* ${ramMb} MB`,
                        `╚══════════════════════╝`,
                        '',
                        `✨ *Tip:* Filtra con \`!menu roleplay\`, \`!menu fun\`, \`!menu descargas\`, \`!menu herramientas\`, \`!menu grupos\`.`,
                    ].join('\n'),
                }, { quoted: m.raw })
            } catch (cardErr) {
                console.warn('[menu] No se pudo generar la tarjeta visual:', cardErr.message)
            }

            const menuText = [
                `╔════ ✦ *CATÁLOGO DE LELOUCH* ✦ ════╗`,
                `║ 📌 *Prefijo:* \`!\`  •  *Comandos:* ${totalCommands}`,
                `║ 📂 *Categorías:* ${sections.map((s) => `${s.emoji} ${s.id}`).join(' · ')}`,
                `╚══════════════════════════════╝`,
                '',
                ...sections.map(formatSectionBlock),
                '',
                `💫 _Usa \`!guia\` para aprender lo básico o \`!menu <categoría>\` para ir rápido._`,
            ].join('\n\n')

            for (const chunk of splitMenuMessage(menuText)) {
                await sock.sendMessage(m.chat.id, { text: chunk })
            }
            await m.react('done')
        } catch (error) {
            console.error('[menu] No se pudo crear el menú:', error)
            await m.react('error')
            return m.reply('ⓘ No pude abrir el menú en este momento.')
        }
    }
}
