import { ApiError } from './errors.js'

export const MAX_BODY_BYTES = 1024 * 1024
const MAX_DISCARDED_BYTES = 4 * 1024 * 1024

const STATUS = Object.freeze({
    invalid_input: 400,
    wrong_password: 401,
    unauthorized: 401,
    invalid_link: 404,
    request_conflict: 409,
    expired: 410,
    payload_too_large: 413,
    too_many_attempts: 429,
    rate_limited: 429,
    server_error: 500,
})

export const jsonResponse = (status, body, headers = {}) => new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
        'cache-control': 'no-store',
        ...(body !== null && { 'content-type': 'application/json; charset=utf-8' }),
        'x-content-type-options': 'nosniff',
        ...headers,
    },
})

export const errorResponse = ({ code, details = {} }, headers = {}) => jsonResponse(
    STATUS[code],
    { error: { code, ...details } },
    details.retryAfterSeconds ? { ...headers, 'retry-after': String(details.retryAfterSeconds) } : headers,
)

export const corsHeaders = (origin, allowedOrigins) => {
    if (!origin || !allowedOrigins.includes(origin)) return { vary: 'Origin' }
    return {
        vary: 'Origin',
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type, authorization, apikey, x-client-info',
        'access-control-expose-headers': 'retry-after',
        'access-control-max-age': '600',
    }
}

// The size cap is enforced while reading: nothing beyond it is ever buffered. The
// rest of a moderately oversized body is discarded, because the gateway answers 504
// when a function replies before consuming the upload. Past that, it is cancelled.
export const readJson = async (request, maxBytes = MAX_BODY_BYTES) => {
    const reader = request.body?.getReader()
    if (!reader) throw new ApiError('invalid_input')

    const declaredTooLarge = Number(request.headers.get('content-length')) > maxBytes
    let chunks = []
    let size = 0
    for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.byteLength
        if (declaredTooLarge || size > maxBytes) chunks = []
        else chunks.push(value)
        if (size > maxBytes + MAX_DISCARDED_BYTES) {
            await reader.cancel().catch(() => {})
            throw new ApiError('payload_too_large')
        }
    }
    if (declaredTooLarge || size > maxBytes) throw new ApiError('payload_too_large')

    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) {
        bytes.set(chunk, offset)
        offset += chunk.byteLength
    }

    try {
        const parsed = JSON.parse(new TextDecoder().decode(bytes))
        if (parsed && typeof parsed === 'object') return parsed
    } catch {
        // Reported below without echoing the payload.
    }
    throw new ApiError('invalid_input')
}

// One IPv6 client usually controls a whole /64, so it counts as a single address.
const networkOf = (ip) => {
    if (!ip.includes(':')) return ip
    const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)
    if (mapped) return mapped[1]
    const [head, tail] = ip.toLowerCase().split('::')
    const groups = head ? head.split(':') : []
    if (tail !== undefined) {
        const rest = tail ? tail.split(':') : []
        groups.push(...Array(Math.max(0, 8 - groups.length - rest.length)).fill('0'), ...rest)
    }
    return `${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':')}::/64`
}

// `cf-connecting-ip` is set by the edge in front of hosted Supabase. Otherwise only
// the last forwarded hop was written by a proxy; earlier entries are client input.
export const clientNetwork = (headers) => {
    const direct = headers.get('cf-connecting-ip')?.trim()
    const forwarded = headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
    return networkOf(direct || forwarded || 'unknown')
}
