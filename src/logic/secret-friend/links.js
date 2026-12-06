export const adminPath = (adminToken) => `/secret-friend/admin/${adminToken}`

export const adminUrl = (origin, adminToken) => `${origin}/#${adminPath(adminToken)}`

export const revealUrl = (origin, linkToken) => `${origin}/#/secret-friend/reveal/${linkToken}`

// The password is deliberately not part of the message.
export const whatsAppUrl = ({ label, exchangeName, link }) => {
    const text = `Hola, ${label}. Este es tu enlace personal del amigo secreto «${exchangeName}»:\n${link}\n\nÁbrelo e ingresa la contraseña del intercambio para saber a quién te toca regalar. No lo compartas.`
    return `https://wa.me/?text=${encodeURIComponent(text)}`
}

export const copyText = async (text, clipboard = globalThis.navigator?.clipboard) => {
    try {
        await clipboard.writeText(text)
        return true
    } catch {
        return false
    }
}
