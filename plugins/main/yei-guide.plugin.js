export default {
    command: true,
    usePrefix: true,
    category: 'main',
    case: ['guia', 'guide', 'tutorial'],
    description: 'Muestra una guía rápida de uso del bot.',
    usage: 'guia',
    script: async (m) => {
        await m.react('wait')
        const guide = [
            '╭○ *Guía rápida de Lelouch*',
            '',
            'Todos los comandos comienzan con *!*.',
            '',
            '*Funciones principales*',
            '╵ !menu / !ayuda / !comandos — abre el catálogo',
            '╵ !ping — prueba la conexión',
            '╵ !sticker / !clip — crea stickers o clips',
            '╵ !ytmp3 / !ytmp4 — descarga de YouTube',
            '╵ !todos — menciona a todos',
            '',
            '*Diversión*',
            '╵ !verdad / !reto',
            '╵ !vdr / !verdad_o_reto / !vdhot (preguntas y retos)',
            '╵ !ship @uno @dos',
            '╵ !ruleta / !ppt / !top',
            '╵ !trivia → responde con !a, !b, !c o !d',
            '╵ !adivina → intenta con !adivina <número>',
            '',
            '*Economía*',
            '╵ !perfil',
            '╵ !daily',
            '╵ !apostar <cantidad|todo>',
            '╵ !robar @usuario',
            '╵ !tienda / !comprar',
            '╵ !casarse / !divorciarse',
            '╵ !subbot create <número> — conecta otra cuenta',
            '',
            'Escribe !menu para ver todas las categorías.',
            '╰╶╴──────╶╴◯',
        ].join('\n')
        await m.react('done')
        return m.reply(guide)
    }
}
