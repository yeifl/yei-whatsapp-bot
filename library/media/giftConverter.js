// ./library/media/giftConverter.js
import fs from 'fs'
import path from 'path'
import { spawn } from 'child_process'
import { getFFmpegPath } from './ffmpegResolver.js'

export async function gifToMp4(buffer) {
    const tempRoot = path.join(process.cwd(), 'storage', 'temp')
    await fs.promises.mkdir(tempRoot, { recursive: true })
    const tempDir = await fs.promises.mkdtemp(path.join(tempRoot, 'yei-gif-'))
    const input = path.join(tempDir, 'input.gif')
    const output = path.join(tempDir, 'output.mp4')
    const ffmpegBin = getFFmpegPath()

    try {
        await fs.promises.writeFile(input, buffer)
        await new Promise((resolve, reject) => {
            const ffm = spawn(ffmpegBin, [
                '-y',
                '-i', input,
                '-movflags', 'faststart',
                '-pix_fmt', 'yuv420p',
                '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                '-c:v', 'libx264',
                '-preset', 'veryfast',
                '-crf', '26',
                '-an',
                '-f', 'mp4',
                output
            ], { windowsHide: true })
            let stderr = ''
            ffm.stderr.on('data', chunk => { stderr += chunk.toString() })
            ffm.once('error', (err) => {
                reject(new Error(`No se pudo ejecutar FFmpeg (${ffmpegBin}): ${err.message}`))
            })
            ffm.once('close', code => {
                if (code === 0) resolve()
                else reject(new Error(`FFmpeg conversion failed (${code}): ${stderr.slice(-500)}`))
            })
        })
        return await fs.promises.readFile(output)
    } finally {
        await fs.promises.rm(tempDir, { recursive: true, force: true })
    }
}
