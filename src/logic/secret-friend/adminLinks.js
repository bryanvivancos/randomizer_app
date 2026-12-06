// Admin links remembered by the browser that created the exchange.
// Only these three fields are ever stored: no passwords and no assignments.
export const ADMIN_LINKS_KEY = 'secretFriendExchanges'

const browserStorage = () => {
    try {
        return window.localStorage
    } catch {
        return null
    }
}

const isEntry = (entry) => typeof entry?.adminToken === 'string' && entry.adminToken !== ''

const pick = ({ adminToken, name, createdAt }) => ({ adminToken, name, createdAt })

export const readAdminLinks = (storage = browserStorage()) => {
    try {
        const parsed = JSON.parse(storage.getItem(ADMIN_LINKS_KEY) ?? '[]')
        return Array.isArray(parsed) ? parsed.filter(isEntry).map(pick) : []
    } catch {
        return []
    }
}

// Returns false when the browser could not keep the link.
export const saveAdminLink = (entry, storage = browserStorage()) => {
    try {
        const others = readAdminLinks(storage).filter((saved) => saved.adminToken !== entry.adminToken)
        storage.setItem(ADMIN_LINKS_KEY, JSON.stringify([pick(entry), ...others]))
        return true
    } catch {
        return false
    }
}
