// Client for the `secret-friend` Edge Function. Errors only carry the contract
// code and its details: never the request, which holds tokens and passwords.

const TIMEOUT_MS = 30_000

const KNOWN_CODES = new Set([
    'invalid_input', 'wrong_password', 'invalid_link', 'request_conflict', 'expired',
    'payload_too_large', 'too_many_attempts', 'rate_limited', 'server_error',
])

const STATUS_FALLBACKS = { 413: 'payload_too_large', 429: 'rate_limited' }

export class SecretFriendError extends Error {
    constructor(code, { fields, remainingAttempts, retryAfterSeconds } = {}) {
        super(code)
        this.name = 'SecretFriendError'
        this.code = code
        Object.assign(this, { fields, remainingAttempts, retryAfterSeconds })
    }
}

const isObject = (value) => Boolean(value) && typeof value === 'object'

const isExpected = {
    create: (data) => typeof data.adminToken === 'string' && data.adminToken !== '',
    admin: (data) => isObject(data.exchange) && Array.isArray(data.participants) && isObject(data.totals),
    participant: (data) => isObject(data.exchange) && typeof data.participant?.label === 'string',
    reveal: (data) => typeof data.assignedTo?.label === 'string',
}

const timeoutSignal = () => globalThis.AbortSignal?.timeout?.(TIMEOUT_MS)

export const createSecretFriendApi = ({ baseUrl, fetchImpl = (...args) => fetch(...args) }) => {
    const root = (baseUrl ?? '').trim().replace(/\/+$/, '')

    const call = async (action, payload) => {
        if (!root) throw new SecretFriendError('not_configured')

        let response
        try {
            response = await fetchImpl(`${root}/functions/v1/secret-friend`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, ...payload }),
                cache: 'no-store',
                credentials: 'omit',
                referrerPolicy: 'no-referrer',
                signal: timeoutSignal(),
            })
        } catch {
            throw new SecretFriendError('network_error')
        }

        let data = null
        try {
            data = await response.json()
        } catch {
            // not JSON (for example a gateway page): handled below
        }

        if (!response.ok) {
            const error = data?.error
            if (KNOWN_CODES.has(error?.code)) throw new SecretFriendError(error.code, error)
            throw new SecretFriendError(STATUS_FALLBACKS[response.status] ?? 'server_error')
        }
        if (!isObject(data) || !isExpected[action](data)) throw new SecretFriendError('server_error')
        return data
    }

    return {
        isConfigured: root !== '',
        create: (request) => call('create', request),
        admin: (adminToken) => call('admin', { adminToken }),
        participant: (linkToken) => call('participant', { linkToken }),
        reveal: (linkToken, password) => call('reveal', { linkToken, password }),
    }
}
