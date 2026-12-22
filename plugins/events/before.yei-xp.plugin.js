import { getYeiProfile, getYeiUser } from '../../library/yeiProfile.js'

export default {
    before: true,
    priority: 1.5,
    script: async (m) => {
        if (!m.chat?.isGroup || m.raw?.key?.fromMe || !m.sender?.id || m.sender.roles?.bot) return

        const user = await getYeiUser(m.sender.id)
        user.name = m.sender.name || user.name
        const profile = user.profile
        profile.messages += 1
        profile.xp += 5

        let levelsGained = 0
        while (profile.xp >= profile.level * 100) {
            profile.xp -= profile.level * 100
            profile.level += 1
            profile.coins += 25
            levelsGained += 1
        }

        if (levelsGained) {
            const levelMessage = levelsGained === 1
                ? `🎉 ¡Subiste al nivel *${profile.level}*! Recibiste *25 monedas*.`
                : `🎉 ¡Subiste ${levelsGained} niveles! Ahora eres nivel *${profile.level}* y recibiste *${levelsGained * 25} monedas*.`
            await m.reply(levelMessage)
        }
    }
}
