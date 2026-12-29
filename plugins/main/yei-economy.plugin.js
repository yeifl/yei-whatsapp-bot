import { getYeiProfile, getYeiUser } from '../../library/yeiProfile.js'
import { sendRoleplayAction } from '../../library/yeiRoleplay.js'

const SHOP = [
    ['novato', '🌱 Novato VIP', 150],
    ['memero', '😂 Rey del Meme', 300],
    ['gamer', '🎮 Pro Gamer', 500],
    ['millonario', '💎 Millonario', 1000],
    ['leyenda', '👑 Leyenda Suprema', 2500],
    ['diablo', '😈 Caos Total', 1800],
]

export default {
    command: true,
    usePrefix: true,
    category: 'main',
    case: ['perfil', 'profile', 'daily', 'diario', 'apostar', 'bet', 'robar', 'casarse', 'divorciarse', 'tienda', 'shop', 'comprar', 'buy'],
    description: 'Perfil, economía, recompensas diarias, tienda y relaciones divertidas.',
    usage: ['perfil [@usuario]', 'daily', 'apostar <cantidad|todo>', 'robar @usuario', 'tienda', 'comprar <id>', 'casarse @usuario', 'divorciarse'],
    script: async (m, { sock }) => {
        await m.react('wait')

        const command = String(m.command || '').toLowerCase()
        const args = (m.args || []).join(' ').trim()
        const mentioned = m.sender?.mentioned?.[0]
        const userId = m.sender.id
        const profile = await getYeiProfile(userId)
        const user = await getYeiUser(userId)
        user.name = m.sender.name || user.name

        if (command === 'perfil' || command === 'profile') {
            const targetUser = mentioned ? await getYeiUser(mentioned) : user
            const target = targetUser.profile
            const nextXp = target.level * 100
            const filled = Math.max(0, Math.min(10, Math.round((target.xp / nextXp) * 10)))
            const rank = target.level >= 30 ? 'Leyenda'
                : target.level >= 20 ? 'Maestro'
                : target.level >= 15 ? 'Diamante'
                : target.level >= 10 ? 'Veterano'
                : target.level >= 6 ? 'Experto'
                : target.level >= 3 ? 'Aprendiz'
                : 'Novato'
            const partner = target.partner
                ? (await getYeiUser(target.partner)).name || 'Pareja'
                : 'Sin pareja'
            const activeTitle = SHOP.find(([id]) => id === target.title)?.[1] || 'Sin título'
            const displayName = mentioned ? targetUser.name || mentioned.split('@')[0] : m.sender.name
            return m.reply([
                '╭○ *Perfil de Lelouch*',
                `╵ 👤 ${displayName}`,
                `╵ 🪙 Monedas: *${target.coins}*`,
                `╵ ⭐ Nivel: *${target.level}* · 🏅 ${rank}`,
                `╵ 📈 XP: ${'█'.repeat(filled)}${'░'.repeat(10 - filled)} ${target.xp}/${nextXp}`,
                `╵ 💬 Mensajes: ${target.messages}`,
                `╵ 🎖️ Título: ${activeTitle}`,
                `╵ 💞 Pareja: ${partner}`,
                '╰╶╴──────╶╴◯',
            ].join('\n'), mentioned ? { mentions: [mentioned] } : {})
        }

        if (command === 'daily' || command === 'diario') {
            const cooldown = 24 * 60 * 60 * 1000
            const remaining = cooldown - (Date.now() - profile.lastDaily)
            if (remaining > 0) {
                const hours = Math.floor(remaining / 3600000)
                const minutes = Math.ceil((remaining % 3600000) / 60000)
                await m.react('error')
                return m.reply(`ⓘ Ya reclamaste tu recompensa. Vuelve en *${hours} h ${minutes} min*.`)
            }
            profile.coins += 100
            profile.lastDaily = Date.now()
            await m.react('done')
            return m.reply('🪙 Recibiste *100 monedas*. ¡Vuelve mañana!')
        }

        if (command === 'apostar' || command === 'bet') {
            if (!args) return m.reply('ⓘ Uso: `!apostar <cantidad|todo>`')
            let amount = args.toLowerCase() === 'todo' ? profile.coins : Number(args)
            if (!Number.isSafeInteger(amount) || amount <= 0) return m.reply('ⓘ Indica una cantidad entera mayor que cero.')
            if (amount > profile.coins) return m.reply('ⓘ No tienes tantas monedas.')

            if (Math.random() < 0.5) {
                profile.coins -= amount
                await m.react('error')
                return m.reply(`🎲 Perdiste *${amount} monedas*.`)
            }

            profile.coins += amount
            await m.react('done')
            return m.reply(`🎲 ¡Ganaste *${amount} monedas*! Saldo: *${profile.coins}*.`)
        }

        if (command === 'robar') {
            if (!m.chat.isGroup) return m.sms('group')
            if (!mentioned || mentioned === userId) return m.reply('ⓘ Menciona a otra persona. Ejemplo: `!robar @usuario`')
            const remaining = 15 * 60 * 1000 - (Date.now() - profile.lastRob)
            if (remaining > 0) return m.reply(`🚓 Espera *${Math.ceil(remaining / 60000)} minutos* antes de volver a intentarlo.`)

            const victim = await getYeiProfile(mentioned)
            if (victim.coins < 20) return m.reply('😅 Esa persona tiene menos de 20 monedas; no hay nada que robar.')
            profile.lastRob = Date.now()
            if (Math.random() < 0.45) {
                const loot = Math.max(10, Math.min(200, Math.floor(victim.coins * (0.15 + Math.random() * 0.2))))
                victim.coins -= loot
                profile.coins += loot
                await m.react('done')
                return m.reply(`🥷 ¡Robo exitoso! Ganaste *${loot} monedas* de @${mentioned.split('@')[0]}.`, { mentions: [userId, mentioned] })
            }

            const fine = Math.min(profile.coins, Math.floor(Math.random() * 40) + 15)
            profile.coins -= fine
            await m.react('error')
            return m.reply(`🚨 ¡Te atraparon! Perdiste *${fine} monedas*.`, { mentions: [userId, mentioned] })
        }

        if (command === 'casarse') {
            if (!mentioned || mentioned === userId) return m.reply('ⓘ Menciona a otra persona para la boda de broma.')
            const partner = await getYeiProfile(mentioned)
            if (profile.partner === mentioned) return m.reply('ⓘ Ya tienes registrada a esa pareja.')
            if (profile.partner || partner.partner) return m.reply('ⓘ Una de las dos personas ya tiene una pareja registrada.')
            profile.partner = mentioned
            partner.partner = userId
            const autor = `@${userId.split('@')[0]}`
            const objetivo = `@${mentioned.split('@')[0]}`
            await sendRoleplayAction(m, sock, {
                gifEndpoints: { waifu: 'handhold', otaku: 'love', nekos: 'kiss' },
                caption: `💍 *¡QUE VIVAN LOS NOVIOS!* ${autor} se casó con ${objetivo} 🎉🥂\n✨ _Matrimonio registrado en sus perfiles (!perfil)._`,
                mentions: [userId, mentioned],
                fallbackLabel: 'BODA ANIME',
                fallbackTitle: 'CASARSE',
                fallbackRecipient: `${m.sender.name || 'Usuario'} + ${(await getYeiUser(mentioned)).name || 'Pareja'}`,
                fallbackBody: '💍 ¡Que vivan los novios! Matrimonio registrado en sus perfiles (!perfil).',
                accent: '#f472b6',
            })
            await m.react('done')
            return
        }

        if (command === 'divorciarse') {
            if (!profile.partner) return m.reply('ⓘ No tienes una pareja registrada.')
            const formerPartner = profile.partner
            const formerProfile = await getYeiProfile(formerPartner)
            if (formerProfile.partner === userId) formerProfile.partner = null
            profile.partner = null
            const autor = `@${userId.split('@')[0]}`
            const objetivo = `@${formerPartner.split('@')[0]}`
            await sendRoleplayAction(m, sock, {
                gifEndpoints: { waifu: 'cry', otaku: 'cry', nekos: 'slap' },
                caption: `💔 *DRAMA TOTAL:* ${autor} se divorció de ${objetivo} y firmó los papeles 📄😭\n📝 _Ahora ambos vuelven a estar solteros en !perfil._`,
                mentions: [userId, formerPartner],
                fallbackLabel: 'DRAMA TOTAL',
                fallbackTitle: 'DIVORCIARSE',
                fallbackRecipient: m.sender.name || 'Usuario',
                fallbackBody: '💔 Ahora ambos vuelven a estar solteros en !perfil.',
                accent: '#94a3b8',
            })
            await m.react('done')
            return
        }

        if (command === 'tienda' || command === 'shop') {
            const list = SHOP.map(([id, name, price]) => `╵ \`${id}\` — ${name} — *${price}* 🪙`).join('\n')
            await m.react('done')
            return m.reply(`╭○ *Tienda Lelouch*\n${list}\n╰╶╴──────╶╴◯\nCompra con \`!comprar <id>\`.`)
        }

        if (command === 'comprar' || command === 'buy') {
            const item = SHOP.find(([id]) => id === args.toLowerCase())
            if (!item) return m.reply('ⓘ Especifica un título válido. Ejemplo: `!comprar memero`')
            const [id, name, price] = item
            profile.titles ||= []
            if (profile.titles.includes(id)) {
                profile.title = id
                await m.react('done')
                return m.reply(`🏅 Ahora tienes equipado el título *${name}*.`)
            }
            if (profile.coins < price) return m.reply(`ⓘ Necesitas *${price - profile.coins} monedas* adicionales.`)
            profile.coins -= price
            profile.titles.push(id)
            profile.title = id
            await m.react('done')
            return m.reply(`✅ Compraste y equipaste *${name}* por *${price} monedas*.`)
        }
    }
}
