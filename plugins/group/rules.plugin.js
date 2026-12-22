// ./plugins/group/rules.plugin.js
export default {
    command: true, usePrefix: true,
    case: ['rules', 'reglas', 'normas'],
    description: 'Muestra las reglas o descripción del grupo.',
    category: 'grupo',
    usage: ['rules', 'reglas'],
    script: async (m) => {
        if (!m.chat.isGroup) return m.sms('group')

        await m.react('wait')

        try {
            const chat = await m.chat.db()
            const settings = chat?.settings || {}

            await m.chat.metaData()
            const groupDesc = m.chat.desc || ''
            const customRules = settings.rulesText || ''

            const rulesContent = customRules || groupDesc

            if (!rulesContent || !rulesContent.trim().length) {
                await m.react('error')
                return m.reply('ⓘ Este grupo no tiene reglas ni descripción configuradas.')
            }

            await m.reply(rulesContent.trim())
            await m.react('done')

        } catch (e) {
            console.error('Rules Plugin Error:', e)
            await m.react('error')
            return m.reply('ⓘ Error al obtener las reglas del grupo: ' + e.message)
        }
    }
}