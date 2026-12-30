// ./library/media/mediaConverter.js
import ff from 'fluent-ffmpeg'
import webp from 'node-webpmux'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { spawn } from 'child_process'
import { Canvas, loadImage } from '@napi-rs/canvas'
import { getFFmpegPath } from './ffmpegResolver.js'

const ffmpegBinary = getFFmpegPath()
if (ffmpegBinary) {
    ff.setFfmpegPath(ffmpegBinary)
}

function runFfmpegBuffer(args, inputBuffer) {
    return new Promise((resolve, reject) => {
        const proc = spawn(ffmpegBinary || 'ffmpeg', args, { windowsHide: true })
        const out = []
        let err = ''
        proc.stdout.on('data', (d) => out.push(d))
        proc.stderr.on('data', (d) => { err += d.toString() })
        proc.once('error', reject)
        proc.once('close', (code) => {
            if (code === 0) resolve(Buffer.concat(out))
            else reject(new Error(`ffmpeg exit ${code}: ${err.slice(-300)}`))
        })
        proc.stdin.on('error', () => {})
        proc.stdin.end(inputBuffer)
    })
}

async function imageBufferToWebp(mediaBuffer) {
    try {
        const img = await loadImage(mediaBuffer)
        const canvas = new Canvas(512, 512)
        const ctx = canvas.getContext('2d')

        const scale = Math.min(512 / img.width, 512 / img.height)
        const w = img.width * scale
        const h = img.height * scale
        const x = (512 - w) / 2
        const y = (512 - h) / 2

        ctx.drawImage(img, x, y, w, h)
        return await canvas.toBuffer('image/webp')
    } catch {
        // Respaldo con FFmpeg para cualquier formato raro (GIF, BMP, TIFF, AVIF, etc.)
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stk-img-'))
        const input = path.join(dir, 'in.bin')
        const output = path.join(dir, 'out.webp')
        try {
            fs.writeFileSync(input, mediaBuffer)
            await new Promise((resolve, reject) => {
                ff(input)
                    .outputOptions([
                        '-frames:v', '1',
                        '-vf', 'format=rgba,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000',
                        '-vcodec', 'libwebp',
                        '-q:v', '75'
                    ])
                    .toFormat('webp')
                    .on('error', reject)
                    .on('end', resolve)
                    .save(output)
            })
            return fs.readFileSync(output)
        } finally {
            fs.rmSync(dir, { recursive: true, force: true })
        }
    }
}

// Perfiles progresivos para que incluso stickers de 10-15 segundos quepan bajo 500 KB
const WEBP_PROFILES = [
    { size: 512, fps: 12, quality: 55 },
    { size: 512, fps: 10, quality: 40 },
    { size: 512, fps: 8, quality: 28 },
    { size: 384, fps: 8, quality: 24 },
    { size: 320, fps: 6, quality: 20 },
    { size: 256, fps: 5, quality: 16 }
]
const STICKER_MAX_BYTES = 500 * 1024

function encodeWebp(inputFile, outputFile, { size = 512, fps, quality, seconds }) {
    const videoFilter = `scale=${size}:${size}:force_original_aspect_ratio=decrease,fps=${fps},format=rgba,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=#00000000`

    return new Promise((resolve, reject) => {
        ff(inputFile)
            .outputOptions([
                '-vcodec', 'libwebp',
                '-vf', videoFilter,
                '-loop', '0',
                '-ss', '00:00:00',
                '-t', String(seconds),
                '-q:v', String(quality),
                '-compression_level', '4',
                '-preset', 'default',
                '-an'
            ])
            .toFormat('webp')
            .on('error', reject)
            .on('end', resolve)
            .save(outputFile)
    })
}

async function videoBufferToWebp(mediaBuffer, { seconds = 15, maxBytes = STICKER_MAX_BYTES } = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stk-'))
    const input = path.join(dir, 'in.bin')
    const output = path.join(dir, 'out.webp')
    const targetSeconds = Math.max(1, Math.min(Number(seconds) || 15, 15))

    try {
        fs.writeFileSync(input, mediaBuffer)

        let index = targetSeconds > 10 ? 1 : 0
        let result = null

        for (; index < WEBP_PROFILES.length; index++) {
            await encodeWebp(input, output, { ...WEBP_PROFILES[index], seconds: targetSeconds })
            result = fs.readFileSync(output)
            if (result.length <= maxBytes) break
        }

        // Si no cabe el WebP animado, generar un único fotograma.
        if (!result?.length || result.length > maxBytes) {
            result = await runFfmpegBuffer([
                '-i', 'pipe:0', '-frames:v', '1',
                '-vf', 'scale=256:256:force_original_aspect_ratio=decrease,pad=256:256:(ow-iw)/2:(oh-ih)/2:color=#00000000',
                '-c:v', 'libwebp', '-q:v', '35', '-f', 'webp', 'pipe:1'
            ], mediaBuffer)
            if (!result.length || result.length > maxBytes) {
                throw new Error('No se pudo generar un sticker dentro del tamaño máximo.')
            }
        }

        return result
    } catch (error) {
        console.warn('[mediaConverter] Falló WebP animado, usando fotograma estático:', error.message)
        const frame = await runFfmpegBuffer([
            '-i', 'pipe:0', '-frames:v', '1',
            '-vf', 'scale=256:256:force_original_aspect_ratio=decrease,pad=256:256:(ow-iw)/2:(oh-ih)/2:color=#00000000',
            '-c:v', 'libwebp', '-q:v', '35', '-f', 'webp', 'pipe:1'
        ], mediaBuffer)
        if (!frame.length || frame.length > maxBytes) throw error
        return frame
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

function buildExif(metadata = {}) {
    const packname = metadata.packname ?? 'Lelouch Bot'
    const author = metadata.author ?? 'Yei'
    const categories = metadata.categories || ['🤖']

    const json = {
        'sticker-pack-name': packname,
        'sticker-pack-publisher': author,
        'emojis': categories
    }

    const exifAttr = Buffer.from([
        0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
        0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00
    ])

    const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8')
    const exif = Buffer.concat([exifAttr, jsonBuff])
    exif.writeUIntLE(jsonBuff.length, 14, 4)
    return exif
}

async function attachExifSafe(webpBuffer, metadata = {}) {
    try {
        const img = new webp.Image()
        await img.load(webpBuffer)
        img.exif = buildExif(metadata)
        return await img.save(null)
    } catch (error) {
        console.warn('[mediaConverter] No se pudo insertar EXIF; se enviará el WebP sin metadatos:', error.message)
        return webpBuffer
    }
}

async function writeExif(mediaBuffer, metadata = {}, isVideo = false) {
    const webpBuffer = isVideo
        ? await videoBufferToWebp(mediaBuffer, metadata)
        : await imageBufferToWebp(mediaBuffer)
    const result = await attachExifSafe(webpBuffer, metadata)
    if (isVideo && result.length > (metadata.maxBytes ?? STICKER_MAX_BYTES)) {
        throw new Error('El sticker final supera el tamaño máximo.')
    }
    return result
}

async function stickerWebp(stickerBuffer, metadata = {}) {
    try {
        return await attachExifSafe(stickerBuffer, metadata)
    } catch {
        const converted = await imageBufferToWebp(stickerBuffer)
        return attachExifSafe(converted, metadata)
    }
}

const imageWebp = async (media, metadata = {}) => await writeExif(media, metadata, false)
const videoWebp = async (media, metadata = {}) => await writeExif(media, metadata, true)

export { imageWebp, videoWebp, stickerWebp, runFfmpegBuffer }
