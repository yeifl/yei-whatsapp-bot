// ./plugins/tools/whatmusic.plugin.js
export default {
    command: true, usePrefix: true,
    case: ['shazam', 'whatmusic', 'quemusica', 'idmusic', 'reconocer'],
    description: 'Reconoce canciones a partir de un audio o video citado con ACRCloud.',
    category: 'herramientas',
    usage: ['whatmusic ‹citar audio/video›', 'shazam ‹citar audio/video›'],
    script: async (m, { sock, scrapers }) => {
        const isMediaQuoted = m.quoted?.content?.isMedia || ['audioMessage', 'videoMessage', 'documentMessage', 'ptvMessage'].includes(m.quoted?.type)
        if (!m.quoted || !isMediaQuoted) {
            return m.reply('ⓘ Responde a una nota de voz, audio o video corto para identificar la música.')
        }

        await m.react('wait')

        try {
            const rawQuoted = m.quoted.raw || { key: m.quoted.key, message: m.quoted.message }
            const mediaBuffer = await sock.downloadMedia(rawQuoted)

            if (!mediaBuffer || !mediaBuffer.length) {
                await m.react('error')
                return m.reply('ⓘ No se pudo descargar el audio para el análisis.')
            }

            const acrScraper = scrapers.file('tools/acrcloud.scraper.js')
            if (!acrScraper) {
                await m.react('error')
                return m.reply('ⓘ El módulo de reconocimiento de música no está disponible en scrapers.')
            }

            const res = await acrScraper.identify(mediaBuffer)
            if (!res.status || !res.result) {
                await m.react('error')
                return m.reply(`ⓘ ${res.msg || 'No se pudo identificar ninguna canción en el audio.'}`)
            }

            const data = res.result

            const ytTarget = data.ytLink || `${data.title} ${data.artist}`
            const bodyText = [
                `╭○ *Reconocimiento*`,
                `╵ 𝄞 Canción: ${data.title}`,
                `╵ ✦ Artista: ${data.artist}`,
                `╵ ✎ Álbum: ${data.album || 'Single'}`,
                `╵ 𖦹 Género: ${data.genres || 'Desconocido'}`,
                `╵ 𝄜 Lanzamiento: ${data.date || 'Desconocido'}`,
                `╵ ▶︎ Coincidencia: ${data.score}%`,
                `╵ 🎧 Audio: !ytmp3 ${ytTarget}`,
                `╵ 🎬 Video: !ytmp4 ${ytTarget}`,
                '╰╶╴──────╶╴─╶╴◯'
            ].join('\n')

            await sock.sendMessage(m.chat.id, { text: bodyText })

            await m.react('done')

        } catch (e) {
            console.error('WhatMusic Error:', e)
            await m.react('error')
            m.reply(`ⓘ Error al procesar el audio: ${e.message}`)
        }
    }
}