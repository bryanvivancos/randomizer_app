// Runtime-agnostic request handler for the `secret-friend` function.
// Persistence is injected, so the same code runs under Vitest and in Deno.
import { PASSWORD_ITERATIONS, createCipher, hashPassword, hmacHex, isToken, randomToken, sha256Hex, verifyPassword } from './crypto.js'
import { drawAssignments } from './draw.js'
import { ApiError, describeError, logToConsole } from './errors.js'
import { clientNetwork, corsHeaders, errorResponse, jsonResponse, readJson } from './http.js'
import { LOGO_URL_SECONDS, parseLogo } from './logo.js'
import { LIMITS, labelParticipants, validateExchange } from './rules.js'

const DAY_MS = 86_400_000

const isoDate = (date) => date.toISOString().slice(0, 10)

// Data stays available through day 30 after the event and expires at the next midnight (UTC).
const expiryOf = (eventDate) => new Date(Date.parse(`${eventDate}T00:00:00Z`) + (LIMITS.retentionDays + 1) * DAY_MS).toISOString()

const publicExchange = (row) => ({
    name: row.name,
    eventDate: row.eventDate,
    budget: Number(row.budget),
    currency: row.currency,
    groupName: row.groupName,
    message: row.message,
})

export const createSecretFriendHandler = ({
    store,
    linkKey,
    allowedOrigins,
    now = () => new Date(),
    passwordIterations = PASSWORD_ITERATIONS,
    log = logToConsole,
}) => {
    const assertAvailable = (row) => {
        if (!row) throw new ApiError('invalid_link')
        if (Date.parse(row.expiresAt) <= now().getTime()) throw new ApiError('expired')
        return row
    }

    const lookup = async (token, find) => {
        if (!isToken(token)) throw new ApiError('invalid_link')
        const hash = await sha256Hex(token)
        return { hash, row: assertAvailable(await find(hash)) }
    }

    // Raw addresses are never stored.
    const ipHashOf = (request) => hmacHex(linkKey, `ip:${clientNetwork(request.headers)}`)

    // A missing logo is not worth failing the whole page.
    const logoOf = async (path) => {
        const none = { logoUrl: null, logoUrlExpiresAt: null }
        if (!path) return none
        try {
            const logoUrl = await store.signLogoUrl(path)
            return { logoUrl, logoUrlExpiresAt: new Date(now().getTime() + LOGO_URL_SECONDS * 1000).toISOString() }
        } catch (error) {
            log({ fn: 'secret-friend', step: 'sign_logo', ...describeError(error) })
            return none
        }
    }

    const discardLogo = async (path) => {
        if (!path) return
        try {
            await store.removeLogos([path])
        } catch (error) {
            // The scheduled cleanup sweeps unreferenced logos.
            log({ fn: 'secret-friend', step: 'discard_logo', ...describeError(error) })
        }
    }

    const parseCreation = (body) => {
        const yesterday = isoDate(new Date(now().getTime() - DAY_MS))
        const { value, errors } = validateExchange(body.exchange, { today: yesterday })
        const { logo, error } = parseLogo(body.logo)
        const fields = { ...errors }
        if (error) fields.logo = error
        if (body.acceptedTerms !== true) fields.acceptedTerms = 'Debes aceptar las condiciones'
        if (!isToken(body.requestKey)) fields.requestKey = 'La solicitud no es válida, recarga la página'
        if (Object.keys(fields).length) throw new ApiError('invalid_input', { fields })
        return { requestKey: body.requestKey, value, logo }
    }

    // Keyed with the request key, which is never stored, so a database leak does
    // not turn the fingerprint into a fast way to guess the password.
    const fingerprintOf = (requestKey, value, logo) => hmacHex(requestKey, JSON.stringify([
        value.name, value.organizerName, value.eventDate, value.budget, value.currency, value.participants,
        value.includeOrganizer, value.groupName, value.message, value.password, logo?.type ?? null, logo?.data ?? null,
    ]))

    const replay = async (cipher, existing, fingerprint) => {
        if (existing.fingerprint !== fingerprint) throw new ApiError('request_conflict')
        return jsonResponse(201, { adminToken: await cipher.decrypt(existing.adminTokenCipher, existing.adminTokenHash) })
    }

    const sealToken = async (cipher) => {
        const token = randomToken()
        const hash = await sha256Hex(token)
        return { token, hash, cipher: await cipher.encrypt(token, hash) }
    }

    const create = async (body, request, cipher) => {
        const { requestKey, value, logo } = parseCreation(body)
        const requestKeyHash = await sha256Hex(requestKey)
        const fingerprint = await fingerprintOf(requestKey, value, logo)

        const existing = await store.findCreation(requestKeyHash)
        if (existing) return replay(cipher, existing, fingerprint)

        const quota = await store.reserveCreation(await ipHashOf(request), requestKeyHash)
        if (!quota.allowed) throw new ApiError('rate_limited', { retryAfterSeconds: quota.retryAfterSeconds })

        const exchangeId = crypto.randomUUID()
        const participants = await Promise.all(labelParticipants(value.participants).map(async (label, position) => {
            const link = await sealToken(cipher)
            return { id: crypto.randomUUID(), position, label, linkTokenHash: link.hash, linkTokenCipher: link.cipher }
        }))
        const assignments = drawAssignments(participants.map((participant) => participant.id))
        const admin = await sealToken(cipher)
        const passwordHash = await hashPassword(value.password, passwordIterations)
        const logoPath = logo ? `${exchangeId}.${logo.extension}` : null

        if (logo) await store.uploadLogo(logoPath, logo.bytes, logo.type)

        let result
        try {
            result = await store.createExchange({
                requestKeyHash,
                fingerprint,
                exchange: {
                    id: exchangeId,
                    adminTokenHash: admin.hash,
                    adminTokenCipher: admin.cipher,
                    name: value.name,
                    organizerName: value.organizerName,
                    eventDate: value.eventDate,
                    budget: value.budget,
                    currency: value.currency,
                    groupName: value.groupName,
                    message: value.message,
                    passwordHash,
                    logoPath,
                    expiresAt: expiryOf(value.eventDate),
                },
                participants,
                assignments,
            })
        } catch (error) {
            // The transaction may have committed before the connection failed. If that
            // cannot be checked, the logo is left for the scheduled sweep.
            const committed = await store.findCreation(requestKeyHash).catch(() => undefined)
            if (committed === null || (committed && committed.logoPath !== logoPath)) await discardLogo(logoPath)
            throw error
        }

        if (!result.created) {
            await discardLogo(logoPath)
            return replay(cipher, result.existing, fingerprint)
        }
        return jsonResponse(201, { adminToken: admin.token })
    }

    const admin = async (body, request, cipher) => {
        const { row } = await lookup(body.adminToken, (hash) => store.getAdmin(hash))
        const participants = await Promise.all(row.participants.map(async (participant) => ({
            id: participant.id,
            label: participant.label,
            revealedAt: participant.revealedAt ? new Date(participant.revealedAt).toISOString() : null,
            linkToken: await cipher.decrypt(participant.linkTokenCipher, participant.linkTokenHash),
        })))
        const revealed = participants.filter((participant) => participant.revealedAt).length

        return jsonResponse(200, {
            exchange: { ...publicExchange(row), organizerName: row.organizerName, ...await logoOf(row.logoPath) },
            participants,
            totals: { total: participants.length, revealed, pending: participants.length - revealed },
        })
    }

    const participant = async (body) => {
        const { row } = await lookup(body.linkToken, (hash) => store.getParticipant(hash))
        return jsonResponse(200, {
            exchange: { ...publicExchange(row), ...await logoOf(row.logoPath) },
            participant: { label: row.label },
        })
    }

    const reveal = async (body, request) => {
        const { hash, row } = await lookup(body.linkToken, (linkHash) => store.getParticipant(linkHash))

        const password = typeof body.password === 'string' ? body.password.normalize('NFC') : ''
        if (!password || password.length > LIMITS.passwordMax) {
            const message = password ? `Usa como máximo ${LIMITS.passwordMax} caracteres` : 'Este campo es obligatorio'
            throw new ApiError('invalid_input', { fields: { password: message } })
        }

        // The attempt is reserved before the slow verification, so parallel guesses
        // cannot get past the limit. A correct password gives it back.
        const attempt = await store.reservePasswordAttempt(hash, await ipHashOf(request))
        if (!attempt.allowed) throw new ApiError('too_many_attempts', { retryAfterSeconds: attempt.retryAfterSeconds })
        if (!await verifyPassword(password, row.passwordHash)) {
            throw new ApiError('wrong_password', { remainingAttempts: attempt.remaining })
        }
        await store.releasePasswordAttempt(attempt.attemptId)

        const assignedTo = await store.reveal(hash)
        if (!assignedTo) throw new ApiError('expired')
        return jsonResponse(200, { assignedTo: { label: assignedTo.label } })
    }

    const actions = new Map(Object.entries({ create, admin, participant, reveal }))

    return async (request) => {
        const origin = request.headers.get('origin')
        const cors = corsHeaders(origin, allowedOrigins)
        let action
        try {
            if (request.method === 'OPTIONS') return jsonResponse(204, null, cors)
            // Browsers on other sites must not be able to trigger side effects.
            if (request.method !== 'POST' || (origin && !allowedOrigins.includes(origin))) throw new ApiError('invalid_input')

            const body = await readJson(request)
            const run = actions.get(body.action)
            if (!run) throw new ApiError('invalid_input')
            action = body.action

            const response = await run(body, request, createCipher(linkKey))
            for (const [name, value] of Object.entries(cors)) response.headers.set(name, value)
            return response
        } catch (error) {
            if (error instanceof ApiError) return errorResponse(error, cors)
            log({ fn: 'secret-friend', action, ...describeError(error) })
            return errorResponse({ code: 'server_error' }, cors)
        }
    }
}
