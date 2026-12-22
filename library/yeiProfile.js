const PROFILE_DEFAULTS = {
    coins: 50,
    xp: 0,
    level: 1,
    messages: 0,
    lastDaily: 0,
    lastRob: 0,
    titles: [],
    title: null,
    partner: null,
}

export async function getYeiUser(userId) {
    if (!userId) throw new Error('No se puede cargar el perfil sin un ID de usuario.')
    const users = await global.db.open('@users')
    users[userId] ||= { name: '', banned: false, roles: {} }
    const user = users[userId]
    user.profile ||= {}
    for (const [key, value] of Object.entries(PROFILE_DEFAULTS)) {
        if (user.profile[key] === undefined || user.profile[key] === null) {
            user.profile[key] = Array.isArray(value) ? [...value] : value
        }
    }
    return user
}

export async function getYeiProfile(userId) {
    const user = await getYeiUser(userId)
    return user.profile
}
