import { createInterface } from 'readline/promises'
import fs from 'fs/promises'
import path from 'path'

function normalizeOwnerNumber(value, source) {
    const raw = String(value ?? '').trim()
    if (!raw) return ''
    if (!/^\+?[\d\s()-]+$/.test(raw)) {
        throw new Error(`${source} debe contener solo dígitos y separadores telefónicos.`)
    }

    const number = raw.replace(/\D/g, '')
    if (!/^\d{8,15}$/.test(number)) {
        throw new Error(`${source} debe incluir el código de país y tener entre 8 y 15 dígitos.`)
    }
    return number
}

export async function ensureOwnerNumber(storagePath) {
    await fs.mkdir(storagePath, { recursive: true })
    const configPath = path.join(storagePath, 'owner.json')
    const environmentNumber = normalizeOwnerNumber(process.env.OWNER_NUMBER, 'OWNER_NUMBER')
    let savedNumber = ''

    if (!environmentNumber) {
        try {
            const saved = JSON.parse(await fs.readFile(configPath, 'utf8'))
            savedNumber = normalizeOwnerNumber(saved.ownerNumber, 'storage/owner.json')
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw new Error(`No se pudo leer la configuración local del owner: ${error.message}`, { cause: error })
            }
        }
    }

    let ownerNumber = environmentNumber || savedNumber
    if (!ownerNumber) {
        if (!process.stdin.isTTY || !process.stdout.isTTY) {
            throw new Error('Falta OWNER_NUMBER y no hay una terminal interactiva para configurarlo.')
        }

        const readline = createInterface({ input: process.stdin, output: process.stdout })
        try {
            console.log('Configuración inicial: el número del owner se guardará localmente en storage/owner.json.')
            while (!ownerNumber) {
                const input = (await readline.question('Número del owner con código de país (solo dígitos): ')).trim()
                try {
                    ownerNumber = normalizeOwnerNumber(input, 'El número')
                    if (!ownerNumber) console.log('El número es obligatorio.')
                } catch (error) {
                    console.log(error.message)
                }
            }
        } finally {
            readline.close()
        }
    }

    if (ownerNumber !== savedNumber) {
        await fs.writeFile(configPath, `${JSON.stringify({ ownerNumber }, null, 2)}\n`, {
            encoding: 'utf8',
            mode: 0o600
        })
    }

    process.env.OWNER_NUMBER = ownerNumber
    return ownerNumber
}
