function bareId(value) {
    return String(value || '').split('@')[0].split(':')[0]
}

function toJid(value) {
    const text = String(value || '')
    if (!text) return null
    if (text.includes('@')) return text
    const number = text.replace(/\D/g, '')
    return number ? `${number}@s.whatsapp.net` : null
}

function findParticipant(m, value) {
    const id = bareId(value)
    if (!id) return null
    return (m.chat?.participants || []).find((participant) =>
        [participant.id, participant.jid, participant.lid, participant.phoneNumber]
            .some((candidate) => candidate && bareId(candidate) === id)
    ) || null
}

export function resolveYeiJid(m, value) {
    if (!value) return null
    const participant = findParticipant(m, value)
    const phoneNumber = participant?.phoneNumber
    if (phoneNumber) return toJid(phoneNumber)

    const jid = participant?.jid || participant?.id || participant?.lid || value
    return String(jid).endsWith('@lid') ? null : toJid(jid)
}

export function getYeiMention(m, value, fallback = 'Usuario') {
    const jid = resolveYeiJid(m, value)
    return {
        jid,
        text: jid ? `@${bareId(jid)}` : fallback,
    }
}

export function getYeiParticipantName(m, value) {
    const participant = findParticipant(m, value)
    return participant?.notify || participant?.name || participant?.pushName || ''
}
