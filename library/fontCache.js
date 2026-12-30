import fs from 'fs/promises'
import path from 'path'
import got from 'got'
import { GlobalFonts, canvasAvailable } from './canvas.js'

const pending = new Map()
const retryAfter = new Map()
const registered = new Set()
const directory = path.resolve('storage/fonts')

async function registerFont({ name, url, file }) {
    if (!url) return false
    const target = path.join(directory, file)
    if (registered.has(target)) return true
    if (pending.has(target)) return pending.get(target)
    if ((retryAfter.get(target) || 0) > Date.now()) return false
    const task = (async () => {
        try {
            await fs.mkdir(directory, { recursive: true })
            try {
                await fs.access(target)
            } catch {
                const data = await got(url, { timeout: { request: 7000 }, retry: { limit: 0 } }).buffer()
                const signature = data.subarray(0, 4).toString('hex')
                if (!['00010000', '4f54544f', '74727565', '774f4646', '774f4632'].includes(signature)) {
                    throw new Error('La respuesta no contiene una fuente reconocida.')
                }
                await fs.writeFile(target, data)
            }
            if (!GlobalFonts.registerFromPath(target, name)) throw new Error('No se pudo registrar la fuente.')
            registered.add(target)
            return true
        } catch (error) {
            retryAfter.set(target, Date.now() + 60000)
            console.warn(`[fonts] ${name}: ${error.message}`)
            return false
        } finally {
            pending.delete(target)
        }
    })()
    pending.set(target, task)
    return task
}

export async function loadConfiguredFonts(fonts) {
    if (!canvasAvailable) return false
    const results = await Promise.all(fonts.filter(font => font.url).map(registerFont))
    return results.length > 0 && results.every(Boolean)
}
