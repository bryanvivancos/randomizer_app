import { describe, expect, it } from 'vitest'
import { PASSWORD_ITERATIONS, createCipher, hashPassword, isToken, randomToken, sha256Hex, timingSafeEqualText, verifyPassword } from './crypto.js'

const key = Buffer.alloc(32, 7).toString('base64')

describe('tokens', () => {
    it('generates distinct 256 bit base64url tokens', () => {
        const tokens = Array.from({ length: 200 }, randomToken)
        expect(new Set(tokens).size).toBe(200)
        for (const token of tokens) {
            expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
            expect(Buffer.from(token, 'base64url')).toHaveLength(32)
            expect(isToken(token)).toBe(true)
        }
    })

    it('rejects anything that is not a token', () => {
        for (const value of [undefined, 5, '', 'abc', `${'a'.repeat(42)}=`, 'a'.repeat(44)]) expect(isToken(value)).toBe(false)
    })

    it('hashes with SHA-256', async () => {
        expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    })
})

describe('link cipher', () => {
    it('round trips and never repeats a ciphertext', async () => {
        const cipher = createCipher(key)
        const token = randomToken()
        const first = await cipher.encrypt(token, 'row-1')
        expect(first).not.toContain(token)
        expect(await cipher.encrypt(token, 'row-1')).not.toBe(first)
        expect(await cipher.decrypt(first, 'row-1')).toBe(token)
    })

    it('rejects tampered data, another row and another key', async () => {
        const cipher = createCipher(key)
        const sealed = await cipher.encrypt('secret', 'row-1')
        const tampered = sealed.slice(0, -2) + (sealed.endsWith('AA') ? 'BB' : 'AA')
        await expect(cipher.decrypt(tampered, 'row-1')).rejects.toThrow()
        await expect(cipher.decrypt(sealed, 'row-2')).rejects.toThrow()
        await expect(createCipher(Buffer.alloc(32, 8).toString('base64')).decrypt(sealed, 'row-1')).rejects.toThrow()
    })

    it('requires a 32 byte key', () => {
        for (const bad of [undefined, '', 'short', Buffer.alloc(16).toString('base64'), '!!!']) {
            expect(() => createCipher(bad)).toThrow(/LINK_ENCRYPTION_KEY/)
        }
    })
})

describe('passwords', () => {
    it('uses salted PBKDF2-SHA256 with 600000 iterations by default', async () => {
        expect(PASSWORD_ITERATIONS).toBe(600_000)
        const first = await hashPassword('secret1')
        const second = await hashPassword('secret1')
        expect(first).toMatch(/^pbkdf2-sha256\$600000\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{43}$/)
        expect(first).not.toBe(second)
        expect(await verifyPassword('secret1', first)).toBe(true)
        expect(await verifyPassword('secret2', first)).toBe(false)
    })

    it('rejects malformed stored hashes', async () => {
        expect(await verifyPassword('secret1', 'secret1')).toBe(false)
    })

    it('compares strings', () => {
        expect(timingSafeEqualText('abc', 'abc')).toBe(true)
        expect(timingSafeEqualText('abc', 'abd')).toBe(false)
        expect(timingSafeEqualText('abc', 'abcd')).toBe(false)
    })
})
