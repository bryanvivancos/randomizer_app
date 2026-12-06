import { fromBase64 } from './crypto.js'
import { LIMITS, LOGO_TYPES, validateLogoMeta } from './rules.js'

const EXTENSIONS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/
const INVALID_IMAGE = 'Usa una imagen PNG, JPG o WebP'

const startsWith = (bytes, signature, offset = 0) => signature.every((byte, index) => bytes[offset + index] === byte)
const ascii = (text) => Array.from(text, (char) => char.charCodeAt(0))

const sniffType = (bytes) => {
    if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
    if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg'
    if (startsWith(bytes, ascii('RIFF')) && startsWith(bytes, ascii('WEBP'), 8)) return 'image/webp'
    return null
}

// Returns `{ logo }` (null when absent) or `{ error }` with a message for the user.
export const parseLogo = (input) => {
    if (input === null || input === undefined) return { logo: null }

    const { type, data } = typeof input === 'object' ? input : {}
    if (!LOGO_TYPES.includes(type) || typeof data !== 'string' || data.length % 4 !== 0 || !BASE64.test(data)) {
        return { error: INVALID_IMAGE }
    }

    const size = (data.length / 4) * 3 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0)
    const sizeError = validateLogoMeta({ type, size }, LIMITS.logoStoredMaxBytes)
    if (sizeError) return { error: sizeError }

    const bytes = fromBase64(data)
    if (sniffType(bytes) !== type) return { error: INVALID_IMAGE }

    return { logo: { type, bytes, data, extension: EXTENSIONS[type] } }
}

// Lifetime of the signed URLs that show a logo. The browser renews them before they expire.
export const LOGO_URL_SECONDS = 600
