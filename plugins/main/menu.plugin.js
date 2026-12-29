import path from 'path'
import { Canvas } from '@napi-rs/canvas'
import { countTotalCommands, inspectPlugins } from '../../library/pluginInspector.js'

const SECTION_GROUPS = [
    { title: 'General', categories: ['main'] },
    { title: 'Diversión y juegos', categories: ['fun', 'funny'] },
    { title: 'Grupos', categories: ['grupo', 'group', 'adm'] },
    { title: 'Herramientas', categories: ['herramientas', 'tools'] },
    { title: 'Descargas', categories: ['downloader', 'download'] },
    { title: 'Owner', categories: ['owner'] },
]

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
    if (days) return `${days} d`
    if (hours) return `${hours} h`
    return `${minutes} min`
}

function drawStat(ctx, x, title, value, accent) {
    roundedRect(ctx, x, 360, 280, 130, 22)
    ctx.fillStyle = 'rgba(255,255,255,0.07)'
    ctx.fill()
    ctx.fillStyle = accent
    ctx.fillRect(x + 24, 384, 5, 76)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#9fb3c8'
    ctx.font = '600 23px sans-serif'
    ctx.fillText(title.toUpperCase(), x + 48, 406)
    ctx.fillStyle = '#f7fbff'
    ctx.font = 'bold 42px sans-serif'
    ctx.fillText(value, x + 48, 458)
}

function createMenuCard({ name, role, commandCount, categoryCount, uptime }) {
    const width = 1000
    const height = 560
    const canvas = new Canvas(width, height)
    const ctx = canvas.getContext('2d')

    const background = ctx.createLinearGradient(0, 0, width, height)
    background.addColorStop(0, '#071522')
    background.addColorStop(0.52, '#102c3b')
    background.addColorStop(1, '#17162f')
    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)

    const glow = ctx.createRadialGradient(810, 105, 12, 810, 105, 430)
    glow.addColorStop(0, 'rgba(55, 215, 187, 0.27)')
    glow.addColorStop(1, 'rgba(55, 215, 187, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(380, 0, 620, 560)

    ctx.strokeStyle = 'rgba(194, 229, 239, 0.07)'
    ctx.lineWidth = 1
    for (let x = 30; x < width; x += 38) {
        for (let y = 24; y < height; y += 38) {
            ctx.beginPath()
            ctx.arc(x, y, 1.2, 0, Math.PI * 2)
            ctx.stroke()
        }
    }

    roundedRect(ctx, 32, 30, width - 64, height - 60, 30)
    ctx.strokeStyle = 'rgba(203, 236, 243, 0.22)'
    ctx.lineWidth = 2
    ctx.stroke()

    const accent = ctx.createLinearGradient(75, 0, 440, 0)
    accent.addColorStop(0, '#59f0c2')
    accent.addColorStop(1, '#76a9ff')
    ctx.textAlign = 'left'
    ctx.fillStyle = accent
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('LELOUCH BOT  /  WHATSAPP ASSISTANT', 78, 93)

    ctx.fillStyle = '#f5fbff'
    ctx.font = 'bold 82px sans-serif'
    ctx.fillText('Hola,', 74, 205)
    ctx.fillStyle = accent
    ctx.fillText(truncate(name, 18), 74, 296)

    ctx.fillStyle = '#b7c8d6'
    ctx.font = '27px sans-serif'
    ctx.fillText(`Tu panel de comandos${role ? ` · ${role}` : ''}`, 80, 340)

    roundedRect(ctx, 760, 72, 164, 48, 24)
    ctx.fillStyle = 'rgba(52, 211, 153, 0.14)'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(786, 96, 7, 0, Math.PI * 2)
    ctx.fillStyle = '#56e6a3'
    ctx.fill()
    ctx.fillStyle = '#b9f4d5'
    ctx.font = 'bold 17px sans-serif'
    ctx.fillText('EN LÍNEA', 804, 102)

    drawStat(ctx, 74, 'Comandos', String(commandCount), '#59f0c2')
    drawStat(ctx, 360, 'Categorías', String(categoryCount), '#76a9ff')
    drawStat(ctx, 646, 'Activo', uptime, '#c6a5ff')

    ctx.fillStyle = '#b7c8d6'
    ctx.font = '22px sans-serif'
    ctx.fillText('Prefijo de comandos', 78, 525)
    roundedRect(ctx, 315, 497, 70, 42, 14)
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 25px sans-serif'
    ctx.fillText('!', 342, 526)

    return canvas.toBuffer('image/jpeg', 88)
}

function getCategoryEntries(plugins, categories) {
    const rows = []
    const seen = new Set()
    const prefix = global.config?.prefixes?.[0] || '!'

    for (const plugin of plugins) {
        const legacyCategories = plugin.legacyCategory || []
        const legacyUsage = plugin.legacyUsage || []
        const entries = plugin.list?.length
            ? plugin.list.filter((item) => categories.includes(item.category) || categories.includes(item.cat))
                .map((item) => item.usage || item.text || item.cmd)
            : legacyCategories
                .filter((category) => categories.includes(category))
                .flatMap(() => legacyUsage.length ? legacyUsage : plugin.case)

        for (const entry of entries) {
            if (!entry) continue
            const command = `${plugin.usePrefix ? prefix : ''}${entry}`
            if (seen.has(command)) continue
            seen.add(command)
            rows.push(`├ ${command}`)
        }
    }
    return rows
}

function getSections(plugins) {
    const sections = SECTION_GROUPS.map(({ title, categories }) => ({
        title,
        rows: getCategoryEntries(plugins, categories),
    })).filter((section) => section.rows.length)

    const included = new Set(SECTION_GROUPS.flatMap((section) => section.categories))
    const extraCategories = [...new Set(plugins.flatMap((plugin) => [
        ...plugin.legacyCategory,
        ...(plugin.list || []).flatMap((item) => [item.category, item.cat].filter(Boolean)),
    ]))].filter((category) => !included.has(category))

    for (const category of extraCategories) {
        const rows = getCategoryEntries(plugins, [category])
        if (rows.length) {
            sections.push({
                title: category.charAt(0).toUpperCase() + category.slice(1),
                rows,
            })
        }
    }
    return sections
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
    description: 'Muestra un panel visual y el catálogo de comandos.',
    category: 'main',
    usage: 'menu',
    script: async (m, { sock }) => {
        await m.react('wait')
        try {
            const inspection = await inspectPlugins(path.join(process.cwd(), 'plugins'), { includeNonPrefixed: true })
            const sections = getSections(inspection.items)
            const totalCommands = countTotalCommands(inspection.items)
            const role = m.sender.role('root') ? 'Root'
                : m.sender.role('owner') ? 'Owner'
                : m.sender.role('admin') ? 'Admin'
                : 'Usuario'
            const card = createMenuCard({
                name: m.sender?.name || m.sender?.number || 'Usuario',
                role,
                commandCount: totalCommands,
                categoryCount: sections.length,
                uptime: formatActiveTime(process.uptime()),
            })

            await sock.sendMessage(m.chat.id, {
                image: card,
                caption: '✨ *Lelouch Bot* · Catálogo de comandos\nEscribe `!menu` cuando quieras volver a consultar esta guía.',
            })

            const menuText = [
                '╭━━━ ✦ *MENÚ DE LELOUCH* ✦ ━━━╮',
                ...sections.map((section) => [
                    `\n┏━━━ ✧ *${section.title.toUpperCase()}*`,
                    ...section.rows,
                    '┗━━━━━━━━━━━━━━━━',
                ].join('\n')),
                '\n💡 Prefijo: `!` · Escribe `!guia` para una introducción rápida.',
            ].join('\n')

            for (const chunk of splitMenuMessage(menuText)) {
                await sock.sendMessage(m.chat.id, { text: chunk })
            }
            await m.react('done')
        } catch (error) {
            console.error('[menu] No se pudo crear el menú:', error)
            await m.react('error')
            return m.reply(`ⓘ No pude crear el menú: ${error.message}`)
        }
    }
}
