// WebCrypto helpers that run unchanged in Node and in the Deno edge runtime.
import { ConfigError } from './errors.js'

export const PASSWORD_ITERATIONS = 600_000
const HASH_SCHEME = 'pbkdf2-sha256'
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export const toBase64Url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export const fromBase64 = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0))

const toHex = (buffer) => Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('')

const randomBytes = (length) => crypto.getRandomValues(new Uint8Array(length))

// 256 bit link and request tokens.
export const randomToken = () => toBase64Url(randomBytes(32))

export const isToken = (value) => typeof value === 'string' && TOKEN_PATTERN.test(value)

// Tokens carry 256 bits of entropy, so a fast hash is enough for lookups.
export const sha256Hex = async (text) => toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)))

export const hmacHex = async (secret, message) => {
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(message)))
}

export const timingSafeEqualText = (left, right) => {
    const a = encoder.encode(left)
    const b = encoder.encode(right)
    let difference = a.length ^ b.length
    for (let i = 0; i < a.length; i += 1) difference |= a[i] ^ (b[i] ?? 0)
    return difference === 0
}

const decodeKey = (base64Key) => {
    let bytes
    try {
        bytes = fromBase64(base64Key)
    } catch {
        bytes = null
    }
    if (bytes?.length !== 32) throw new ConfigError('LINK_ENCRYPTION_KEY must be 32 bytes encoded in base64')
    return bytes
}

// AES-256-GCM for the tokens the organizer panel has to recover. `context` is
// authenticated, so a ciphertext copied to another row does not decrypt.
export const createCipher = (base64Key) => {
    const keyBytes = decodeKey(base64Key)
    const key = crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt', 'decrypt'])
    const params = (iv, context) => ({ name: 'AES-GCM', iv, additionalData: encoder.encode(context) })

    return {
        async encrypt(text, context) {
            const iv = randomBytes(12)
            const sealed = await crypto.subtle.encrypt(params(iv, context), await key, encoder.encode(text))
            return `v1.${toBase64Url(iv)}.${toBase64Url(new Uint8Array(sealed))}`
        },
        async decrypt(payload, context) {
            const [version, iv, sealed] = payload.split('.')
            if (version !== 'v1' || !iv || !sealed) throw new Error('Unknown ciphertext format')
            return decoder.decode(await crypto.subtle.decrypt(params(fromBase64(iv), context), await key, fromBase64(sealed)))
        },
    }
}

const derive = async (password, salt, iterations) => {
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
    return toBase64Url(new Uint8Array(bits))
}

export const hashPassword = async (password, iterations = PASSWORD_ITERATIONS) => {
    const salt = randomBytes(16)
    return `${HASH_SCHEME}$${iterations}$${toBase64Url(salt)}$${await derive(password, salt, iterations)}`
}

export const verifyPassword = async (password, stored) => {
    const [scheme, iterations, salt, expected] = stored.split('$')
    if (scheme !== HASH_SCHEME || !expected) return false
    return timingSafeEqualText(await derive(password, fromBase64(salt), Number(iterations)), expected)
}
