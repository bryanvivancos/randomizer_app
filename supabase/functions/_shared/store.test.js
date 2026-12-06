import { describe, expect, it } from 'vitest'
import { createSupabaseStore } from './store.js'

const fakeFetch = (reply) => {
    const calls = []
    const fetch = async (url, init) => {
        calls.push({ url, init })
        const { status = 200, body = null } = reply(url) ?? {}
        return new Response(body === null ? null : JSON.stringify(body), { status })
    }
    return { fetch, calls }
}

const make = (reply, options = {}) => {
    const fake = fakeFetch(reply)
    const store = createSupabaseStore({ url: 'http://kong:8000', serviceKey: 'header.payload.signature', fetch: fake.fetch, ...options })
    return { store, calls: fake.calls }
}

describe('supabase store', () => {
    it('calls SQL functions with the service key', async () => {
        const { store, calls } = make(() => ({ body: { allowed: true } }))
        expect(await store.reserveCreation('ip', 'request')).toEqual({ allowed: true })
        expect(calls[0].url).toBe('http://kong:8000/rest/v1/rpc/sf_reserve_creation')
        expect(calls[0].init.headers).toMatchObject({ apikey: 'header.payload.signature', authorization: 'Bearer header.payload.signature' })
        expect(JSON.parse(calls[0].init.body)).toEqual({ p_ip_hash: 'ip', p_request_key_hash: 'request' })
    })

    it('sends new style secret keys only as apikey', async () => {
        const { store, calls } = make(() => ({ body: null }), { serviceKey: 'sb_secret_fake' })
        await store.getAdmin('hash')
        expect(calls[0].init.headers.authorization).toBeUndefined()
    })

    it('reports failures without response details', async () => {
        const { store } = make(() => ({ status: 409, body: { code: '23505', message: 'duplicate', details: 'Key (password_hash)=(leak)' } }))
        const error = await store.getAdmin('hash').catch((e) => e)
        expect(error).toMatchObject({ operation: 'sf_get_admin', status: 409, code: '23505' })
        expect(`${error.message} ${JSON.stringify(error)}`).not.toContain('leak')
    })

    it('builds signed logo URLs on the public address', async () => {
        const { store, calls } = make(() => ({ body: { signedURL: '/object/sign/exchange-logos/a.png?token=t' } }), { publicUrl: 'http://127.0.0.1:54321/' })
        expect(await store.signLogoUrl('a.png')).toBe('http://127.0.0.1:54321/storage/v1/object/sign/exchange-logos/a.png?token=t')
        expect(calls[0].url).toBe('http://kong:8000/storage/v1/object/sign/exchange-logos/a.png')
        expect(JSON.parse(calls[0].init.body)).toEqual({ expiresIn: 600 })
    })

    it('uploads and removes objects in the private bucket', async () => {
        const { store, calls } = make(() => ({ body: {} }))
        await store.uploadLogo('a.png', new Uint8Array([1]), 'image/png')
        await store.removeLogos(['a.png'])
        await store.removeLogos([])
        expect(calls.map((c) => [c.init.method, c.url])).toEqual([
            ['POST', 'http://kong:8000/storage/v1/object/exchange-logos/a.png'],
            ['DELETE', 'http://kong:8000/storage/v1/object/exchange-logos'],
        ])
        expect(JSON.parse(calls[1].init.body)).toEqual({ prefixes: ['a.png'] })
    })

    it('requires the platform configuration', () => {
        expect(() => createSupabaseStore({ url: '', serviceKey: '' })).toThrow()
    })
})
