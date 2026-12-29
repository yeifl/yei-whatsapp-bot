import {
    resolveRoleplayActor,
    resolveRoleplayTarget,
    sendRoleplayAction,
} from '../../library/yeiRoleplay.js'

// Comandos de roleplay replicados fielmente desde Kira (textos, emojis y endpoints por proveedor)
const ACTIONS = {
    abrazar: {
        gifEndpoints: { waifu: 'hug', otaku: 'hug', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} abrazó muy fuerte a ${objetivo} 🫂💖`,
        body: (autor, objetivo) => `${autor} abrazó muy fuerte a ${objetivo} 🫂💖`,
    },
    abrazo: {
        gifEndpoints: { waifu: 'hug', otaku: 'hug', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le dio un abrazo gigante a ${objetivo} 🤗`,
        body: (autor, objetivo) => `${autor} le dio un abrazo gigante a ${objetivo} 🤗`,
    },
    acariciar: {
        gifEndpoints: { waifu: 'pat', otaku: 'pat', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} acarició suavemente a ${objetivo} 🥰`,
        body: (autor, objetivo) => `${autor} acarició suavemente a ${objetivo} 🥰`,
    },
    apapachar: {
        gifEndpoints: { waifu: 'cuddle', otaku: 'cuddle', nekos: 'cuddle' },
        texto: (autor, objetivo) => `${autor} apapachó con muchísimo cariño a ${objetivo} 🥹💞`,
        body: (autor, objetivo) => `${autor} apapachó con muchísimo cariño a ${objetivo} 🥹💞`,
    },
    bailar: {
        gifEndpoints: { waifu: 'dance', otaku: 'dance', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} se puso a bailar con ${objetivo} 💃🕺🎶`,
        body: (autor, objetivo) => `${autor} se puso a bailar con ${objetivo} 💃🕺🎶`,
    },
    bailelento: {
        gifEndpoints: { otaku: 'dance', waifu: 'wink', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} invita a ${objetivo} a un baile lento, solo si le apetece 💃🕺`,
        body: (autor, objetivo) => `${autor} invita a ${objetivo} a un baile lento, solo si le apetece 💃🕺`,
    },
    beso: {
        gifEndpoints: { waifu: 'kiss', otaku: 'kiss', nekos: 'kiss' },
        texto: (autor, objetivo) => `${autor} le dio un beso a ${objetivo} 😘`,
        body: (autor, objetivo) => `${autor} le dio un beso a ${objetivo} 😘`,
    },
    cachetada: {
        gifEndpoints: { waifu: 'slap', otaku: 'slap', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} le dio una cachetada épica a ${objetivo} ✋💥`,
        body: (autor, objetivo) => `${autor} le dio una cachetada épica a ${objetivo} ✋💥`,
    },
    cantar: {
        gifEndpoints: { waifu: 'wink', otaku: 'dance', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le cantó una serenata a todo pulmón a ${objetivo} 🎤🎶`,
        body: (autor, objetivo) => `${autor} le cantó una serenata a todo pulmón a ${objetivo} 🎤🎶`,
    },
    cocinar: {
        gifEndpoints: { waifu: 'smile', otaku: 'celebrate', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} le cocinó un platillo delicioso a ${objetivo} 👨‍🍳🍳`,
        body: (autor, objetivo) => `${autor} le cocinó un platillo delicioso a ${objetivo} 👨‍🍳🍳`,
    },
    coquetear: {
        gifEndpoints: { waifu: 'wink', otaku: 'dance', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le coquetea a ${objetivo} con una sonrisa y un cumplido, sin presión 😉`,
        body: (autor, objetivo) => `${autor} le coquetea a ${objetivo} con una sonrisa y un cumplido, sin presión 😉`,
    },
    correr: {
        gifEndpoints: { otaku: 'run', waifu: 'yeet', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} salió corriendo a toda velocidad de ${objetivo} 🏃‍♂️💨`,
        body: (autor, objetivo) => `${autor} salió corriendo a toda velocidad de ${objetivo} 🏃‍♂️💨`,
    },
    dormir: {
        gifEndpoints: { otaku: 'sleep', waifu: 'cuddle', nekos: 'cuddle' },
        texto: (autor, objetivo) => `${autor} se quedó dormido/a junto a ${objetivo} 😴💤`,
        body: (autor, objetivo) => `${autor} se quedó dormido/a junto a ${objetivo} 😴💤`,
    },
    enojar: {
        gifEndpoints: { otaku: 'mad', waifu: 'bully', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} se enojó muchísimo con ${objetivo} 😡💢`,
        body: (autor, objetivo) => `${autor} se enojó muchísimo con ${objetivo} 😡💢`,
    },
    golpear: {
        gifEndpoints: { waifu: 'bonk', otaku: 'punch', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} golpeó sin piedad a ${objetivo} 👊🔥`,
        body: (autor, objetivo) => `${autor} golpeó sin piedad a ${objetivo} 👊🔥`,
    },
    llorar: {
        gifEndpoints: { waifu: 'cry', otaku: 'cry', nekos: 'cuddle' },
        texto: (autor, objetivo) => `${autor} se puso a llorar desconsoladamente por culpa de ${objetivo} 😭`,
        body: (autor, objetivo) => `${autor} se puso a llorar desconsoladamente por culpa de ${objetivo} 😭`,
    },
    morder: {
        gifEndpoints: { waifu: 'bite', otaku: 'bite', nekos: 'cuddle' },
        texto: (autor, objetivo) => `${autor} mordió a ${objetivo} 😈🦷`,
        body: (autor, objetivo) => `${autor} mordió a ${objetivo} 😈🦷`,
    },
    patear: {
        gifEndpoints: { waifu: 'kick', otaku: 'kick', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} mandó a volar de una patada a ${objetivo} 🦵💨`,
        body: (autor, objetivo) => `${autor} mandó a volar de una patada a ${objetivo} 🦵💨`,
    },
    pegar: {
        gifEndpoints: { waifu: 'bonk', otaku: 'punch', nekos: 'slap' },
        texto: (autor, objetivo) => `${autor} le pegó un buen golpe de anime a ${objetivo} 🤕💥`,
        body: (autor, objetivo) => `${autor} le pegó un buen golpe de anime a ${objetivo} 🤕💥`,
    },
    reir: {
        gifEndpoints: { otaku: 'laugh', waifu: 'happy', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} se rió a carcajadas con ${objetivo} 😂🤣`,
        body: (autor, objetivo) => `${autor} se rió a carcajadas con ${objetivo} 😂🤣`,
    },
    salto: {
        gifEndpoints: { waifu: 'happy', otaku: 'cheers', nekos: 'pat' },
        texto: (autor, objetivo) => `${autor} saltó de la emoción con ${objetivo} 🦘✨`,
        body: (autor, objetivo) => `${autor} saltó de la emoción con ${objetivo} 🦘✨`,
    },
    saludar: {
        gifEndpoints: { waifu: 'wave', otaku: 'wave', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} saludó con mucha energía a ${objetivo} 👋😊`,
        body: (autor, objetivo) => `${autor} saludó con mucha energía a ${objetivo} 👋😊`,
    },
    seducir: {
        gifEndpoints: { waifu: 'wink', otaku: 'dance', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le lanza una mirada coqueta a ${objetivo} y le propone una cita; aceptar es opcional 😏`,
        body: (autor, objetivo) => `${autor} le lanza una mirada coqueta a ${objetivo} y le propone una cita; aceptar es opcional 😏`,
    },
    susurrar: {
        gifEndpoints: { waifu: 'wink', otaku: 'hug', nekos: 'hug' },
        texto: (autor, objetivo) => `${autor} le susurra un cumplido coqueto a ${objetivo}, respetando sus límites 🤫`,
        body: (autor, objetivo) => `${autor} le susurra un cumplido coqueto a ${objetivo}, respetando sus límites 🤫`,
    },
}

export default {
    command: true,
    usePrefix: true,
    category: 'fun',
    case: Object.keys(ACTIONS),
    description: 'Acciones de roleplay estilo Kira con GIFs anime (beso, abrazo, cachetada, etc.).',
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
        const body = action.body(actor.name, target.name)

        await sendRoleplayAction(m, sock, {
            gifEndpoints: action.gifEndpoints,
            caption,
            mentions,
            fallbackLabel: 'ROLEPLAY ANIME',
            fallbackTitle: command.toUpperCase(),
            fallbackRecipient: target.name,
            fallbackBody: body,
            accent: '#b78cff',
        })
        await m.react('done')
    },
}
