import path from 'path'
import dotenv from 'dotenv'
import { ensureOwnerNumber } from './core/library/ownerSetup.js'
import { CoreI } from './core/index.js'

dotenv.config()
const ownerNumber = await ensureOwnerNumber(path.resolve('./storage'))
await import('./config.js')

const bot = new CoreI(null, {
    STORAGE: path.resolve('./storage'),
    CONFIG: path.resolve('./config.js'),
    OWNER_NUMBER: ownerNumber,
    MODULEREGISTRY: [
        {
            folder: path.resolve('./plugins'),
            suffix: '.plugin.js',
            defaultContext: {
                usePrefix: true,
                stubtype: false,
                command: false
            }
        },
        {
            mainLogic: true,
            folder: path.resolve('./handlers'),
            suffix: '.handler.js',
            defaultContext: {
                enabled: true
            }
        },
        {
            folder: path.resolve('./library/scrapers'),
            suffix: '.scraper.js',
            defaultContext: {
                enable: true
            }
        },
        {
            folder: path.resolve('./library'),
            suffix: '.extensions.js',
            defaultContext: {
                enable: true
            }
        },
        {
            folder: path.resolve('./library/builders'),
            suffix: '.builder.js',
            defaultContext: {
                enable: true
            }
        }
    ]
})

await bot.start()