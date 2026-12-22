import { spawn } from 'child_process'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { getFFmpegPath } from '../../library/media/ffmpegResolver.js'

const MAX_VIDEO_BYTES = 64 * 1024 * 1024

function runFFmpeg(binary, args) {
    return new Promise((resolve, reject) => {
        const process = spawn(binary, args, { stdio: ['ignore', 'ignore', 'pipe'] })
        let stderr = ''
        process.stderr.on('data', (chunk) => { stderr += chunk.toString() })
        process.once('error', reject)
        process.once('close', (code) => {
            if (code === 0) resolve()
            else reject(new Error(`FFmpeg terminó con código ${code}: ${stderr.slice(-500)}`))
        })
    })
}

async function getTargetVideo(m) {
    const type = m.quoted?.type || m.type
    if (type !== 'videoMessage') return null
    const buffer = m.quoted ? await m.getQuotedMedia() : await m.content?.media?.download()
    if (!buffer?.length) throw new Error('No se pudo descargar el video.')
    return { buffer, raw: m.quoted?.raw || m.raw, type }
}

export default {
    command: true,
    usePrefix: true,
    category: 'herramientas',
    case: ['video', 'vid', 'clip'],
    description: 'Reenvía un video o crea un clip cuadrado de hasta seis segundos con audio.',
    usage: ['video (envía o cita un video)', 'clip (envía o cita un video)'],
    script: async (m, { sock }) => {
        const source = m.quoted?.messageData || m.messageData
        if (Number(source?.fileLength) > MAX_VIDEO_BYTES) {
            return m.reply('ⓘ El video supera el límite de 64 MB.')
        }

        let target
        try {
            target = await getTargetVideo(m)
        } catch (error) {
            await m.react('error')
            return m.reply(`ⓘ No pude descargar el video: ${error.message}`)
        }
        if (!target) return m.reply('ⓘ Envía un video o responde a uno con `!video` o `!clip`.')
        if (target.buffer.length > MAX_VIDEO_BYTES) {
            return m.reply('ⓘ El video supera el límite de 64 MB.')
        }

        await m.react('wait')
        if (m.command === 'video' || m.command === 'vid') {
            await sock.sendMessage(m.chat.id, {
                video: target.buffer,
                mimetype: 'video/mp4',
                caption: '🎬 Video con su audio original.',
            }, { quoted: m.raw })
            await m.react('done')
            return
        }

        const ffmpeg = getFFmpegPath()
        if (!ffmpeg) {
            await m.react('error')
            return m.reply('ⓘ No encuentro FFmpeg. Instálalo y vuelve a intentarlo.')
        }

        const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'yei-clip-'))
        const input = path.join(tempDir, 'input-video')
        const output = path.join(tempDir, 'clip.mp4')
        try {
            await fs.writeFile(input, target.buffer)
            await runFFmpeg(ffmpeg, [
                '-y', '-i', input,
                '-t', '6',
                '-vf', 'scale=640:640:force_original_aspect_ratio=increase,crop=640:640',
                '-map', '0:v:0', '-map', '0:a?',
                '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28',
                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
                '-movflags', '+faststart',
                output,
            ])
            const clip = await fs.readFile(output)
            await sock.sendMessage(m.chat.id, {
                video: clip,
                mimetype: 'video/mp4',
                caption: '🎬 Clip cuadrado con audio (máximo 6 segundos).',
            }, { quoted: m.raw })
            await m.react('done')
        } catch (error) {
            console.error('[video-tools] Error procesando el video:', error)
            await m.react('error')
            return m.reply(`ⓘ No pude procesar el video: ${error.message}`)
        } finally {
            await fs.rm(tempDir, { recursive: true, force: true })
        }
    }
}
