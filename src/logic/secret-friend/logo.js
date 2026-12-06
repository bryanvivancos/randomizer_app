import { LIMITS, LOGO_TYPES, validateLogoMeta } from '../../../supabase/functions/_shared/rules.js'

const ENCODINGS = [['image/webp', 0.85], ['image/webp', 0.65], ['image/png']]
const MIN_DIMENSION = 64

export class LogoError extends Error {}

export const fitWithin = (width, height, max) => {
    const scale = Math.min(1, max / Math.max(width, height))
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

const decodeInBrowser = (file) => createImageBitmap(file)

// Browsers without WebP encoding answer with a PNG blob, which is accepted too.
const encodeInBrowser = (image, { width, height }, type, quality) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d').drawImage(image, 0, 0, width, height)
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

const toBase64 = async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let binary = ''
    for (let start = 0; start < bytes.length; start += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000))
    }
    return btoa(binary)
}

// Validates, downscales and re-encodes a logo into the API shape { type, data }.
export const compressLogo = async (file, { decode = decodeInBrowser, encode = encodeInBrowser } = {}) => {
    const metaError = validateLogoMeta(file, LIMITS.logoInputMaxBytes)
    if (metaError) throw new LogoError(metaError)

    let image
    try {
        image = await decode(file)
    } catch {
        throw new LogoError('No se pudo leer la imagen')
    }

    try {
        for (let max = LIMITS.logoMaxDimension; max >= MIN_DIMENSION; max = Math.floor(max * 0.75)) {
            const size = fitWithin(image.width, image.height, max)
            for (const [type, quality] of ENCODINGS) {
                const blob = await encode(image, size, type, quality)
                if (blob && LOGO_TYPES.includes(blob.type) && blob.size <= LIMITS.logoStoredMaxBytes) {
                    return { type: blob.type, data: await toBase64(blob) }
                }
            }
        }
        throw new LogoError('No se pudo comprimir la imagen. Prueba con otra')
    } finally {
        image.close?.()
    }
}
