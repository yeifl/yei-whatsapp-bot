// ./plugins/main/developer.plugin.js
export default {
    command: true,
    usePrefix: true,
    case: ['creador', 'developer', 'creator'],
    description: 'Muestra la informacion del creador de Lelouch Bot.',
    category: 'main',
    usage: ['creador'],
    script: async (m, { sock }) => {
        await m.react('wait')
        try {
            await sock.sendMessage(m.chat.id, {
                text: [
                    '╭━━━ ✦ *LELOUCH BOT* ✦ ━━━╮',
                    '│ Creador: Yei',
                    '│ Repositorio:',
                    '│ https://github.com/yeifl/whatsapp-bot',
                    '╰━━━━━━━━━━━━━━━━━━━╯',
                ].join('\n'),
            })
            await m.react('done')
        } catch (error) {
            await m.react('error')
            return m.reply(`No se pudo mostrar la informacion del creador: ${error.message}`)
        }
    },
}