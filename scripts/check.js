import { readdir } from 'fs/promises'
import { spawnSync } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import { RETOS, VERDADES } from '../library/yeiTruthDare.data.js'
import { TRIVIA_PREGUNTAS } from '../library/yeiTrivia.data.js'

const root = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(root, '../plugins')

async function findPlugins(directory) {
    const entries = await readdir(directory, { withFileTypes: true })
    const nested = await Promise.all(entries.map(async (entry) => {
        const fullPath = path.join(directory, entry.name)
        if (entry.isDirectory()) return findPlugins(fullPath)
        return entry.name.endsWith('.plugin.js') ? [fullPath] : []
    }))
    return nested.flat()
}

if (VERDADES.length < 100 || RETOS.length < 100) {
    throw new Error(`El banco necesita 100+ verdades y retos; encontrados: ${VERDADES.length}/${RETOS.length}.`)
}
if (TRIVIA_PREGUNTAS.length < 30) {
    throw new Error(`Se requieren 30 preguntas de trivia; encontradas: ${TRIVIA_PREGUNTAS.length}.`)
}

const plugins = await findPlugins(pluginRoot)
const failures = []
for (const file of plugins) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' })
    if (result.status !== 0) failures.push(`${path.relative(pluginRoot, file)}\n${result.stderr || result.stdout}`)
}

if (failures.length) {
    console.error(failures.join('\n\n'))
    process.exitCode = 1
} else {
    console.log(`OK: ${plugins.length} plugins; ${VERDADES.length} verdades; ${RETOS.length} retos; ${TRIVIA_PREGUNTAS.length} trivias.`)
}
