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

    try {
        await fs.promises.writeFile(input, buffer)
        await new Promise((resolve, reject) => {
            const ffm = spawn(getFFmpegPath(), [
                '-y',
                '-i', input,
                '-movflags', 'faststart',
                '-pix_fmt', 'yuv420p',
                '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                '-f', 'mp4',
                output
            ])
            let stderr = ''
            ffm.stderr.on('data', chunk => { stderr += chunk.toString() })
            ffm.once('error', reject)
            ffm.once('close', code => {
                if (code === 0) resolve()
                else reject(new Error(`FFmpeg conversion failed: ${stderr.slice(-500)}`))
            })
        })
        return await fs.promises.readFile(output)
    } finally {
        await fs.promises.rm(tempDir, { recursive: true, force: true })
    }
}