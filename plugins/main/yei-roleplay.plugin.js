import {
    resolveRoleplayActor,
    resolveRoleplayTarget,
    sendRoleplayAction,
} from '../../library/yeiRoleplay.js'

// Comandos de roleplay estilo Nekotina/Kira con banco local de GIFs anime (MP4 instantáneos)
const ACTIONS = {
    abrazar: {
        localCategory: 'hug',
        gifEndpoints: { waifu: 'hug', otaku: 'hug', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} abrazó muy fuerte a ${objetivo} 🫂💖`,
    },
    abrazo: {
        localCategory: 'hug',
        gifEndpoints: { waifu: 'hug', otaku: 'hug', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le dio un abrazo gigante a ${objetivo} 🤗`,
    },
    acariciar: {
        localCategory: 'pat',
        gifEndpoints: { waifu: 'pat', otaku: 'pat', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} acarició suavemente a ${objetivo} 🥰`,
    },
    apapachar: {
        localCategory: 'cuddle',
        gifEndpoints: { waifu: 'cuddle', otaku: 'cuddle', nekos: 'cuddle' },
        texto: (autor, objetivo) => `${autor} apapachó con muchísimo cariño a ${objetivo} 🥹💞`,
    },
    bailar: {
        localCategory: 'dance',
        gifEndpoints: { waifu: 'dance', otaku: 'dance', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} se puso a bailar con ${objetivo} 💃🕺🎶`,
    },
    bailelento: {
        localCategory: 'dance',
        gifEndpoints: { otaku: 'dance', waifu: 'wink', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} invita a ${objetivo} a un baile lento, solo si le apetece 💃🕺`,
    },
    beso: {
        localCategory: 'kiss',
        gifEndpoints: { waifu: 'kiss', otaku: 'kiss', nekos: 'kiss' },
        texto: (autor, objetivo) => `${autor} le dio un beso a ${objetivo} 😘`,
    },
    cachetada: {
        localCategory: 'slap',
        gifEndpoints: { waifu: 'slap', otaku: 'slap', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} le dio una cachetada épica a ${objetivo} ✋💥`,
    },
    cantar: {
        localCategory: 'wink',
        gifEndpoints: { waifu: 'wink', otaku: 'dance', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le cantó una serenata a todo pulmón a ${objetivo} 🎤🎶`,
    },
    cocinar: {
        localCategory: 'smile',
        gifEndpoints: { waifu: 'smile', otaku: 'celebrate', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} le cocinó un platillo delicioso a ${objetivo} 👨‍🍳🍳`,
    },
    coquetear: {
        localCategory: 'wink',
        gifEndpoints: { waifu: 'wink', otaku: 'dance', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le coquetea a ${objetivo} con una sonrisa y un cumplido, sin presión 😉`,
    },
    correr: {
        localCategory: 'run',
        gifEndpoints: { otaku: 'run', waifu: 'yeet', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} salió corriendo a toda velocidad de ${objetivo} 🏃‍♂️💨`,
    },
    dormir: {
        localCategory: 'sleep',
        gifEndpoints: { otaku: 'sleep', waifu: 'cuddle', nekos: 'cuddle' },
        texto: (autor, objetivo) => `${autor} se quedó dormido/a junto a ${objetivo} 😴💤`,
    },
    enojar: {
        localCategory: 'angry',
        gifEndpoints: { otaku: 'mad', waifu: 'bully', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} se enojó muchísimo con ${objetivo} 😡💢`,
    },
    golpear: {
        localCategory: 'punch',
        gifEndpoints: { waifu: 'bonk', otaku: 'punch', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} golpeó sin piedad a ${objetivo} 👊🔥`,
    },
    llorar: {
        localCategory: 'cry',
        gifEndpoints: { waifu: 'cry', otaku: 'cry', nekos: 'cuddle' },
        texto: (autor, objetivo) => `${autor} se puso a llorar desconsoladamente por culpa de ${objetivo} 😭`,
    },
    morder: {
        localCategory: 'bite',
        gifEndpoints: { waifu: 'bite', otaku: 'bite', nekos: 'cuddle' },
        texto: (autor, objetivo) => `${autor} mordió a ${objetivo} 😈🦷`,
    },
    patear: {
        localCategory: 'kick',
        gifEndpoints: { waifu: 'kick', otaku: 'kick', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} mandó a volar de una patada a ${objetivo} 🦵💨`,
    },
    pegar: {
        localCategory: 'bonk',
        gifEndpoints: { waifu: 'bonk', otaku: 'punch', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} le pegó un buen golpe de anime a ${objetivo} 🤕💥`,
    },
    reir: {
        localCategory: 'laugh',
        gifEndpoints: { otaku: 'laugh', waifu: 'happy', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} se rió a carcajadas con ${objetivo} 😂🤣`,
    },
    salto: {
        localCategory: 'happy',
        gifEndpoints: { waifu: 'happy', otaku: 'cheers', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} saltó de la emoción con ${objetivo} 🦘✨`,
    },
    saludar: {
        localCategory: 'wave',
        gifEndpoints: { waifu: 'wave', otaku: 'wave', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} saludó con mucha energía a ${objetivo} 👋😊`,
    },
    seducir: {
        localCategory: 'wink',
        gifEndpoints: { waifu: 'wink', otaku: 'dance', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le lanza una mirada coqueta a ${objetivo} y le propone una cita; aceptar es opcional 😏`,
    },
    susurrar: {
        localCategory: 'blush',
        gifEndpoints: { waifu: 'wink', otaku: 'hug', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le susurra un cumplido coqueto a ${objetivo}, respetando sus límites 🤫`,
    },
}

export default {
    command: true,
    usePrefix: true,
    category: 'fun',
    case: Object.keys(ACTIONS),
    description: 'Acciones de roleplay estilo Nekotina/Kira con GIFs anime aleatorios.',
    usage: ['beso @usuario', 'abrazo @usuario', 'cachetada @usuario'],
    script: async (m, { sock }) => {
        await m.react('wait')

        const command = String(m.command || '').toLowerCase()
        const action = ACTIONS[command]
        if (!action) return

        const actor = resolveRoleplayActor(m)
        const target = resolveRoleplayTarget(m)
        const mentions = [...new Set([actor.jid, target.jid].filter(Boolean))]
        const caption = action.texto(actor.text, target.text, target.isBot)

        await sendRoleplayAction(m, sock, {
            localCategory: action.localCategory,
            gifEndpoints: action.gifEndpoints,
            caption,
            mentions,
        })
        await m.react('done')
    },
}
