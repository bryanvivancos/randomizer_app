// Test-only persistence that mirrors the semantics of the SQL functions.
// The real ones are verified by supabase/tests/integration.mjs.
const HOUR_MS = 3_600_000
const WINDOW_MS = 15 * 60_000
const LINK_WINDOW_MS = 60 * 60_000

export const createMemoryStore = ({ now }) => {
    const data = { exchanges: [], logos: new Map(), creations: [], attempts: [], nextAttemptId: 1 }
    const time = () => now().getTime()
    const secondsUntil = (instant) => Math.max(1, Math.ceil((instant - time()) / 1000))
    const creationRecord = (exchange) => ({
        fingerprint: exchange.fingerprint,
        adminTokenHash: exchange.adminTokenHash,
        adminTokenCipher: exchange.adminTokenCipher,
        logoPath: exchange.logoPath,
    })
    const byRequestKey = (hash) => data.exchanges.find((e) => e.requestKeyHash === hash)
    const byLink = (hash) => {
        for (const exchange of data.exchanges) {
            const participant = exchange.participants.find((p) => p.linkTokenHash === hash)
            if (participant) return { exchange, participant }
        }
        return null
    }
    const isExpired = (exchange) => Date.parse(exchange.expiresAt) <= time()

    return {
        data,
        async findCreation(hash) {
            const exchange = byRequestKey(hash)
            return exchange ? creationRecord(exchange) : null
        },
        async reserveCreation(ipHash, requestKeyHash) {
            const mine = data.creations.filter((c) => c.ipHash === ipHash && c.at > time() - 24 * HOUR_MS)
            const previous = mine.find((c) => c.requestKeyHash === requestKeyHash && c.uses < 10)
            if (previous) {
                previous.uses += 1
                return { allowed: true }
            }
            for (const [window, limit] of [[HOUR_MS, 5], [24 * HOUR_MS, 20]]) {
                const recent = mine.filter((c) => c.at > time() - window)
                if (recent.length >= limit) return { allowed: false, retryAfterSeconds: secondsUntil(recent[recent.length - limit].at + window) }
            }
            data.creations.push({ ipHash, requestKeyHash, at: time(), uses: 1 })
            return { allowed: true }
        },
        async createExchange({ requestKeyHash, fingerprint, exchange, participants, assignments }) {
            const existing = byRequestKey(requestKeyHash)
            if (existing) return { created: false, existing: creationRecord(existing) }
            data.exchanges.push(structuredClone({
                ...exchange,
                requestKeyHash,
                fingerprint,
                participants: participants.map((p) => ({ ...p, revealedAt: null })),
                assignments,
            }))
            return { created: true }
        },
        async getAdmin(hash) {
            const exchange = data.exchanges.find((e) => e.adminTokenHash === hash)
            return exchange ? structuredClone(exchange) : null
        },
        async getParticipant(hash) {
            const found = byLink(hash)
            return found ? structuredClone({ ...found.exchange, label: found.participant.label }) : null
        },
        // 5 failures per 15 minutes for each link and address, and 20 per hour for each link
        async reservePasswordAttempt(linkHash, ipHash) {
            const ofLink = data.attempts.filter((a) => a.linkHash === linkHash && a.at > time() - LINK_WINDOW_MS)
            const ofPair = ofLink.filter((a) => a.ipHash === ipHash && a.at > time() - WINDOW_MS)
            const clears = []
            if (ofPair.length >= 5) clears.push(ofPair[0].at + WINDOW_MS)
            if (ofLink.length >= 20) clears.push(ofLink[0].at + LINK_WINDOW_MS)
            if (clears.length) return { allowed: false, retryAfterSeconds: secondsUntil(Math.max(...clears)) }
            const id = data.nextAttemptId++
            data.attempts.push({ id, linkHash, ipHash, at: time() })
            return { allowed: true, attemptId: id, remaining: Math.min(4 - ofPair.length, 19 - ofLink.length) }
        },
        async releasePasswordAttempt(id) {
            data.attempts = data.attempts.filter((a) => a.id !== id)
        },
        async reveal(hash) {
            const found = byLink(hash)
            if (!found || isExpired(found.exchange)) return null
            const { exchange, participant } = found
            participant.revealedAt ??= now().toISOString()
            const { receiverId } = exchange.assignments.find((a) => a.giverId === participant.id)
            return { label: exchange.participants.find((p) => p.id === receiverId).label }
        },
        async uploadLogo(path, bytes, type) {
            data.logos.set(path, { type, createdAt: time() })
        },
        async removeLogos(paths) {
            for (const path of paths) data.logos.delete(path)
        },
        async signLogoUrl(path) {
            return `http://storage.local/${path}?token=signed`
        },
        async listExpired(limit) {
            return data.exchanges.filter(isExpired).slice(0, limit).map(({ id, logoPath }) => ({ id, logoPath }))
        },
        async deleteExpired(ids) {
            const before = data.exchanges.length
            data.exchanges = data.exchanges.filter((e) => !(ids.includes(e.id) && isExpired(e)))
            return before - data.exchanges.length
        },
        async listOrphanLogos(limit) {
            const used = new Set(data.exchanges.map((e) => e.logoPath))
            return [...data.logos].filter(([path, logo]) => !used.has(path) && logo.createdAt < time() - HOUR_MS).map(([path]) => path).slice(0, limit)
        },
        async purgeRateLimits() {},
    }
}
