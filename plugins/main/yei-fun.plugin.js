import { CHISTES, PIROPOS } from '../../library/yeiPhrases.data.js'
import { RETOS, VERDADES } from '../../library/yeiTruthDare.data.js'
import { getYeiMention, getYeiParticipantName, resolveYeiJid } from '../../library/yeiMentions.js'
import { renderYeiCard } from '../../library/yeiCard.js'

function getUserInfo(m, jid, fallback = 'Usuario') {
    const name = getYeiParticipantName(m, jid) || fallback
    return { ...getYeiMention(m, jid, name), name }
}

function uniqueMentions(...jids) {
    return [...new Set(jids.filter(Boolean))]
}

export default {
    command: true,
    usePrefix: true,
    category: 'main',
    case: ['8ball', 'bola8', 'verdad', 'reto', 'vdr', 'verdad_o_reto', 'vdhot', 'ship', 'gay', 'chiste', 'piropo', 'doxeo'],
    description: 'Preguntas, retos y comandos divertidos con tarjetas visuales.',
    usage: ['8ball <pregunta>', 'verdad', 'reto', 'vdr', 'vdhot', 'ship @usuario1 @usuario2', 'chiste', 'piropo @usuario'],
    script: async (m, { sock }) => {
        await m.react('wait')

        const command = String(m.command || '').toLowerCase()
        const text = (m.args || []).join(' ').trim()
        const mentioned = m.sender?.mentioned?.filter(Boolean) || []
        const actorJid = m.sender?.number
            ? `${m.sender.number}@s.whatsapp.net`
            : m.sender?.id
        const actor = getUserInfo(m, actorJid, m.sender?.name || 'Usuario')

        let label = 'DIVERSIÓN'
        let title = 'MENSAJE'
        let recipient = ''
        let body = ''
        let caption = ''
        let accent = '#8b7bff'
        let mentions = []

        if (command === '8ball' || command === 'bola8') {
            if (!text) return m.reply('ⓘ Escribe una pregunta. Ejemplo: `!8ball ¿Voy a tener suerte hoy?`')
            const answers = ['Sí.', 'No.', 'Tal vez.', 'mi pene', 'ella no te ama', 'eres gay', 'joshua es noob', 'pumba es gordo', 'byron es gay', 'ann lo ama', 'tu pene es pequeño', 'tu pene es grande']
            const answer = answers[Math.floor(Math.random() * answers.length)]
            title = 'BOLA MÁGICA'
            body = `❔ ${text}\n\n🎱 ${answer}`
            caption = `🎱 *Respuesta:* ${answer}`
            recipient = actor.name
            mentions = uniqueMentions(actor.jid)
        } else if (command === 'verdad') {
            const question = VERDADES[Math.floor(Math.random() * VERDADES.length)]
            label = 'DINÁMICAS'
            title = 'VERDAD'
            recipient = actor.name
            body = question
            caption = `🤫 *VERDAD para ${actor.text}*\n${question}`
            accent = '#42d392'
            mentions = uniqueMentions(actor.jid)
        } else if (command === 'reto') {
            const challenge = RETOS[Math.floor(Math.random() * RETOS.length)]
            label = 'DINÁMICAS'
            title = 'RETO'
            recipient = actor.name
            body = challenge
            caption = `🎯 *RETO para ${actor.text}*\n${challenge}`
            accent = '#ff9f43'
            mentions = uniqueMentions(actor.jid)
        } else if (command === 'vdr' || command === 'verdad_o_reto') {
            if (!m.chat.isGroup) return m.sms('group')
            const participants = (m.chat.participants || []).filter((participant) =>
                participant.id && participant.id !== m.bot.id
            )
            const selected = participants[Math.floor(Math.random() * participants.length)]
            const isTruth = Math.random() < 0.5
            const prompt = isTruth
                ? VERDADES[Math.floor(Math.random() * VERDADES.length)]
                : RETOS[Math.floor(Math.random() * RETOS.length)]
            const selectedId = selected?.phoneNumber || selected?.id || selected?.jid || selected?.lid
            const target = getUserInfo(m, selectedId, selected?.notify || 'Miembro del grupo')
            label = 'DINÁMICAS DE GRUPO'
            title = isTruth ? 'VERDAD' : 'RETO'
            recipient = target.name
            body = prompt
            caption = `🎲 ${target.text}, te toca: *${prompt}*`
            accent = isTruth ? '#42d392' : '#ff9f43'
            mentions = uniqueMentions(target.jid)
        } else if (command === 'vdhot') {
            const prompts = [
                'Verdad: ¿Qué detalle amable te parece atractivo en alguien?',
                'Reto: Dedica un cumplido respetuoso a alguien (solo si ambos están cómodos).',
                'Verdad: ¿Qué canción dedicarías en una cita?',
                'Reto: Invita a alguien a un baile imaginario; puede pasar si quiere.',
                'Verdad: ¿Qué cualidad valoras más en una relación?',
                'Reto: Escribe una frase romántica de película, sin etiquetar a nadie.',
                'Verdad: ¿Qué plan sencillo sería una cita perfecta para ti?',
                'Reto: Manda un emoji que describa tu idea de romance.',
            ]
            const prompt = prompts[Math.floor(Math.random() * prompts.length)]
            label = 'DINÁMICA COQUETA'
            title = 'VERDAD O RETO'
            recipient = actor.name
            body = `${prompt}\n\nPuedes pasar sin explicar.`
            caption = `💗 ${actor.text}: *${prompt}*\nPuedes pasar sin explicar.`
            accent = '#f472b6'
            mentions = uniqueMentions(actor.jid)
        } else if (command === 'ship') {
            const users = [...new Set(mentioned)]
            if (users.length < 2) return m.reply('ⓘ Menciona a dos personas. Ejemplo: `!ship @usuario1 @usuario2`')
            const first = getUserInfo(m, resolveYeiJid(m, users[0]), 'Primera persona')
            const second = getUserInfo(m, resolveYeiJid(m, users[1]), 'Segunda persona')
            const percent = Math.floor(Math.random() * 101)
            const hearts = '❤️'.repeat(Math.round(percent / 20)) + '🤍'.repeat(5 - Math.round(percent / 20))
            const phrase = percent >= 90 ? '¡Boda confirmada! Alguien traiga los anillos 💍'
                : percent >= 75 ? '¡Química nivel anime romántico! ✨'
                : percent >= 50 ? 'Hay potencial, falta invitar un café ☕'
                : percent >= 25 ? 'Difícil, pero nada es imposible con memes 😂'
                : 'Compatibilidad de amigos y memes 😅'
            label = 'JUEGO SOCIAL'
            title = 'MEDIDOR DE AMOR'
            recipient = `${first.name} + ${second.name}`
            body = `Compatibilidad: ${percent}% ${hearts}\n\n${phrase}`
            caption = `💘 ${first.text} + ${second.text}\nCompatibilidad: *${percent}%* ${hearts}\n_${phrase}_`
            accent = '#f472b6'
            mentions = uniqueMentions(first.jid, second.jid)
        } else if (command === 'gay') {
            const percent = Math.floor(Math.random() * 101)
            label = 'JUEGO SOCIAL'
            title = 'MEDIDOR DE ARCOÍRIS'
            body = `${percent}%\n\nEs una cifra aleatoria y no describe la orientación de nadie.`
            caption = `🌈 Medidor de arcoíris: *${percent}%*.\nEs una cifra aleatoria y no describe la orientación de nadie.`
            accent = '#e879f9'
        } else if (command === 'chiste') {
            const joke = CHISTES[Math.floor(Math.random() * CHISTES.length)]
            label = 'HUMOR'
            title = 'CHISTE'
            body = joke
            caption = `😂 ${joke}`
            accent = '#fbbf24'
        } else if (command === 'piropo') {
            const compliment = PIROPOS[Math.floor(Math.random() * PIROPOS.length)]
            const target = mentioned[0] ? getUserInfo(m, mentioned[0]) : null
            label = 'MENSAJE BONITO'
            title = 'PIROPO'
            recipient = target?.name || actor.name
            body = compliment
            caption = target ? `✨ ${target.text}, ${compliment}` : `✨ ${compliment}`
            accent = '#f472b6'
            mentions = uniqueMentions(target?.jid)
        } else if (command === 'doxeo') {
            const target = mentioned[0] ? getUserInfo(m, mentioned[0]) : null
            const addresses = ['192.0.2.14', '192.0.2.47', '192.0.2.89', '192.0.2.120']
            const places = ['Isla de los Memes', 'Ciudad Pixel', 'Villa Unicornio', 'Planeta Yei']
            const devices = ['un tostador inteligente', 'una patineta voladora', 'un microondas gamer', 'un teléfono de cartón']
            label = 'BROMA FICTICIA'
            title = 'DOXEO DE BROMA'
            recipient = target?.name || ''
            body = [
                `📍 Ubicación inventada: ${places[Math.floor(Math.random() * places.length)]}`,
                `🌐 IP reservada para documentación: ${addresses[Math.floor(Math.random() * addresses.length)]}`,
                `📱 Dispositivo imaginario: ${devices[Math.floor(Math.random() * devices.length)]}`,
                'No se obtiene ni revela información real.',
            ].join('\n')
            caption = `🕵️ ${target ? `Broma ficticia para ${target.text}. ` : ''}No se obtiene ni revela información real.`
            accent = '#60a5fa'
            mentions = uniqueMentions(target?.jid)
        }

        try {
            const image = renderYeiCard({ label, title, recipient, body, accent })
            await sock.sendMessage(m.chat.id, {
                image,
                caption,
                mentions,
            }, m.raw ? { quoted: m.raw } : {})
            await m.react('done')
        } catch (error) {
            console.error('[yei-fun] No se pudo enviar la tarjeta:', error)
            await m.react('error')
            return m.reply(`ⓘ No pude crear la tarjeta: ${error.message}`)
        }
    }
}
