// Persistence through the Supabase REST APIs with the service role. Every database
// operation is a SQL function; the tables themselves are not accessible.
import { ConfigError } from './errors.js'
import { LOGO_URL_SECONDS } from './logo.js'

export const LOGO_BUCKET = 'exchange-logos'
const SIGNED_URL_SECONDS = LOGO_URL_SECONDS
const TIMEOUT_MS = 10_000

class StoreError extends Error {
    constructor(operation, status, code) {
        super(`${operation} failed with status ${status}`)
        this.name = 'StoreError'
        this.operation = operation
        this.status = status
        this.code = code
    }
}

const trimSlash = (url) => url.replace(/\/+$/, '')

export const createSupabaseStore = ({ url, serviceKey, publicUrl, fetch = globalThis.fetch }) => {
    if (!url || !serviceKey) throw new ConfigError('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required')
    const base = trimSlash(url)
    const publicBase = trimSlash(publicUrl || url)
    // New style secret keys are not JWTs and must not be sent as a bearer token.
    const credentials = { apikey: serviceKey, ...(!serviceKey.startsWith('sb_') && { authorization: `Bearer ${serviceKey}` }) }

    const send = async (operation, path, { method = 'POST', headers = {}, body }) => {
        const response = await fetch(`${base}${path}`, {
            method,
            headers: { ...credentials, ...headers },
            body,
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        const text = await response.text()
        let data = null
        try {
            data = text ? JSON.parse(text) : null
        } catch {
            if (response.ok) throw new StoreError(operation, response.status)
        }
        // Only the error code is kept: messages and details may quote stored values.
        if (!response.ok) throw new StoreError(operation, response.status, data?.code ?? data?.error)
        return data
    }

    const sendJson = (operation, path, payload, method) => send(operation, path, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
    })

    const rpc = (name, args = {}) => sendJson(name, `/rest/v1/rpc/${name}`, args)

    return {
        findCreation: (requestKeyHash) => rpc('sf_find_creation', { p_request_key_hash: requestKeyHash }),
        reserveCreation: (ipHash, requestKeyHash) => rpc('sf_reserve_creation', { p_ip_hash: ipHash, p_request_key_hash: requestKeyHash }),
        createExchange: ({ requestKeyHash, fingerprint, exchange, participants, assignments }) => rpc('sf_create_exchange', {
            p_request_key_hash: requestKeyHash,
            p_fingerprint: fingerprint,
            p_exchange: exchange,
            p_participants: participants,
            p_assignments: assignments,
        }),
        getAdmin: (adminTokenHash) => rpc('sf_get_admin', { p_admin_token_hash: adminTokenHash }),
        getParticipant: (linkTokenHash) => rpc('sf_get_participant', { p_link_token_hash: linkTokenHash }),
        reservePasswordAttempt: (linkTokenHash, ipHash) => rpc('sf_reserve_password_attempt', { p_link_token_hash: linkTokenHash, p_ip_hash: ipHash }),
        releasePasswordAttempt: (attemptId) => rpc('sf_release_password_attempt', { p_attempt_id: attemptId }),
        reveal: (linkTokenHash) => rpc('sf_reveal', { p_link_token_hash: linkTokenHash }),
        listExpired: (limit) => rpc('sf_list_expired', { p_limit: limit }),
        deleteExpired: (ids) => rpc('sf_delete_expired', { p_ids: ids }),
        listOrphanLogos: (limit) => rpc('sf_list_orphan_logos', { p_limit: limit }),
        purgeRateLimits: () => rpc('sf_purge_rate_limits'),

        uploadLogo: async (path, bytes, type) => {
            await send('upload_logo', `/storage/v1/object/${LOGO_BUCKET}/${path}`, { headers: { 'content-type': type }, body: bytes })
        },
        removeLogos: async (paths) => {
            if (paths.length) await sendJson('remove_logos', `/storage/v1/object/${LOGO_BUCKET}`, { prefixes: paths }, 'DELETE')
        },
        signLogoUrl: async (path) => {
            const data = await sendJson('sign_logo', `/storage/v1/object/sign/${LOGO_BUCKET}/${path}`, { expiresIn: SIGNED_URL_SECONDS })
            return `${publicBase}/storage/v1${data.signedURL}`
        },
    }
}
