import { getYeiProfile } from '../../library/yeiProfile.js'
import { TRIVIA_PREGUNTAS } from '../../library/yeiTrivia.data.js'

const guessingGames = new Map()
const triviaGames = new Map()

export default {
    command: true,
    usePrefix: true,
    category: 'fun',
    case: ['ruleta', 'ppt', 'trivia', 'adivina', 'top', 'ranking', 'lb', 'a', 'b', 'c', 'd'],
    description: 'Juegos rápidos de ruleta, piedra-papel-tijera, trivia y ranking.',
    usage: ['ruleta', 'ppt <piedra|papel|tijera>', 'trivia', 'adivina', 'top'],
    script: async (m) => {
        await m.react('wait')
        const command = String(m.command || '').toLowerCase()
        const text = (m.args || []).join(' ').trim().toLowerCase()

        if (command === 'ruleta') {
            const outcomes = [
                { chance: 20, coins: 100, text: '¡Premio mayor! Ganaste *100 monedas*.' },
                { chance: 35, coins: 40, text: 'La suerte estuvo contigo. Ganaste *40 monedas*.' },
                { chance: 30, coins: 0, text: 'La ruleta cayó en blanco. No ganaste monedas.' },
                { chance: 15, coins: -25, text: 'Ronda de castigo. Perdiste *25 monedas*.' },
            ]
            const roll = Math.random() * 100
            let accum = 0
            let result = outcomes[outcomes.length - 1]
            for (const outcome of outcomes) {
                accum += outcome.chance
                if (roll <= accum) {
                    result = outcome
                    break
                }
            }
            const profile = await getYeiProfile(m.sender.id)
            profile.coins = Math.max(0, profile.coins + result.coins)
            await m.react(result.coins >= 0 ? 'done' : 'error')
            return m.reply(`🎰 ${result.text}`)
        }

        if (command === 'ppt') {
            const choices = ['piedra', 'papel', 'tijera']
            if (!choices.includes(text)) return m.reply('ⓘ Uso: `!ppt piedra`, `!ppt papel` o `!ppt tijera`')
            const botChoice = choices[Math.floor(Math.random() * choices.length)]
            const win = (text === 'piedra' && botChoice === 'tijera')
                || (text === 'papel' && botChoice === 'piedra')
                || (text === 'tijera' && botChoice === 'papel')
            const draw = text === botChoice
            const profile = await getYeiProfile(m.sender.id)
            if (win) profile.coins += 25
            await m.react(win ? 'done' : draw ? 'wait' : 'error')
            return m.reply(`✂️ Elegiste *${text}* y yo elegí *${botChoice}*.\n${win ? '¡Ganaste *25 monedas*!' : draw ? 'Empate.' : 'Ganó el bot.'}`)
        }

        if (command === 'trivia') {
            const existing = triviaGames.get(m.chat.id)
            const question = existing?.question || TRIVIA_PREGUNTAS[Math.floor(Math.random() * TRIVIA_PREGUNTAS.length)]
            const game = { question }
            triviaGames.set(m.chat.id, game)
            setTimeout(() => {
                if (triviaGames.get(m.chat.id) === game) triviaGames.delete(m.chat.id)
            }, 30000)
            const options = question.o.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`)
            return m.reply(`🧠 *Trivia*\n${question.p}\n${options.join('\n')}\n\nResponde con *!a*, *!b*, *!c* o *!d* en los próximos 30 segundos.`)
        }

        if (['a', 'b', 'c', 'd'].includes(command)) {
            const question = triviaGames.get(m.chat.id)?.question
            if (!question) {
                await m.react('error')
                return m.reply('ⓘ No hay una trivia activa. Inicia una con `!trivia`.')
            }
            triviaGames.delete(m.chat.id)
            if (['a', 'b', 'c', 'd'].indexOf(command) === question.r) {
                const profile = await getYeiProfile(m.sender.id)
                profile.coins += 50
                await m.react('done')
                return m.reply('✅ ¡Respuesta correcta! Ganaste *50 monedas*.')
            }
            await m.react('error')
            return m.reply(`❌ Incorrecto. La respuesta era *${String.fromCharCode(65 + question.r)}. ${question.o[question.r]}*.`)
        }

        if (command === 'adivina') {
            const key = m.chat.id + ':' + m.sender.id
            let target = guessingGames.get(key)
            if (!text) {
                target = Math.floor(Math.random() * 100) + 1
                guessingGames.set(key, target)
                return m.reply('🔢 Estoy pensando en un número del *1 al 100*. Adivina con `!adivina <número>`.')
            }
            if (!/^\d+$/.test(text)) return m.reply('ⓘ Usa `!adivina` para iniciar o `!adivina <número>` para intentar.')
            if (!target) return m.reply('ⓘ Primero inicia una partida con `!adivina`.')
            const guess = Number(text)
            if (guess < 1 || guess > 100) return m.reply('ⓘ El número debe estar entre 1 y 100.')
            if (guess === target) {
                guessingGames.delete(key)
                const profile = await getYeiProfile(m.sender.id)
                profile.coins += 60
                await m.react('done')
                return m.reply(`🎉 ¡Correcto! Era *${target}*. Ganaste *60 monedas*.`)
            }
            return m.reply(guess < target ? '📈 Es más alto.' : '📉 Es más bajo.')
        }

        if (['top', 'ranking', 'lb'].includes(command)) {
            if (!global.db) return m.reply('ⓘ La base de datos aún no está disponible.')
            const usersDb = await global.db.open('@users')
            const users = Object.values(usersDb)
                .filter((user) => user.profile)
            if (!users.length) return m.reply('ⓘ Todavía no hay datos de ranking.')
            const byCoins = [...users]
                .sort((a, b) => (b.profile.coins || 0) - (a.profile.coins || 0))
                .slice(0, 5)
                .map((user, index) => `╵ ${index + 1}. ${user.name || 'Usuario'} — *${user.profile.coins || 0}* 🪙`)
            const byMessages = [...users]
                .sort((a, b) => (b.profile.messages || 0) - (a.profile.messages || 0))
                .slice(0, 5)
                .map((user, index) => `╵ ${index + 1}. ${user.name || 'Usuario'} — *${user.profile.messages || 0}* 💬`)
            return m.reply([
                '╭○ *Ranking de Lelouch*',
                '*Monedas*',
                ...byCoins,
                '',
                '*Mensajes*',
                ...byMessages,
                '╰╶╴──────╶╴◯',
            ].join('\n'))
        }
    }
}
