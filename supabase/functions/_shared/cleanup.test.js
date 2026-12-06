import { describe, expect, it } from 'vitest'
import { createCleanupHandler } from './cleanup.js'
import { PNG, creation, setup } from './testing/fixtures.js'

const SECRET = 'fake-cleanup-secret-for-tests-only'

const prepare = async () => {
    const context = setup()
    const logo = { type: 'image/png', data: PNG.toString('base64') }
    await context.createExchange(creation({ logo }, { eventDate: '2026-12-10' }))
    await context.createExchange(creation({ logo }, { eventDate: '2027-06-01' }))
    const cleanup = createCleanupHandler({ store: context.store, secret: SECRET, log: (entry) => context.logs.push(entry) })
    const run = async (headers = { 'x-cleanup-secret': SECRET }, method = 'POST') => {
        const response = await cleanup(new Request('http://functions.local/secret-friend-cleanup', { method, headers }))
        return { status: response.status, headers: response.headers, body: await response.json() }
    }
    context.clock.time = Date.parse('2027-02-01T00:00:00Z')
    return { ...context, run }
}

describe('cleanup', () => {
    it('deletes expired exchanges together with their logos and keeps the rest', async () => {
        const { run, store } = await prepare()
        const response = await run()
        expect(response.status).toBe(200)
        expect(response.body).toEqual({ deleted: 1, orphanLogos: 0 })
        expect(response.headers.get('cache-control')).toBe('no-store')
        expect(store.data.exchanges.map((e) => e.eventDate)).toEqual(['2027-06-01'])
        expect([...store.data.logos.keys()]).toEqual([store.data.exchanges[0].logoPath])
    })

    it('drains more than one batch', async () => {
        const { run, store } = await prepare()
        const [template] = store.data.exchanges
        for (let i = 0; i < 230; i += 1) store.data.exchanges.push({ ...template, id: `old-${i}`, logoPath: null })
        expect((await run()).body.deleted).toBe(231)
    })

    it('removes old logos that no exchange references', async () => {
        const { run, store, clock } = await prepare()
        store.data.logos.set('orphan.png', { type: 'image/png', createdAt: clock.time - 2 * 3_600_000 })
        store.data.logos.set('in-flight.png', { type: 'image/png', createdAt: clock.time })
        expect((await run()).body.orphanLogos).toBe(1)
        expect(store.data.logos.has('orphan.png')).toBe(false)
        expect(store.data.logos.has('in-flight.png')).toBe(true)
    })

    it('keeps the rows when storage fails so the next run can retry', async () => {
        const { run, store, logs } = await prepare()
        store.removeLogos = async () => {
            throw new Error('storage down')
        }
        const response = await run()
        expect(response.status).toBe(500)
        expect(response.body).toEqual({ error: { code: 'server_error' } })
        expect(store.data.exchanges).toHaveLength(2)
        expect(logs.length).toBeGreaterThan(0)
    })

    it('requires the shared secret', async () => {
        const { run, store } = await prepare()
        for (const headers of [{}, { 'x-cleanup-secret': 'wrong' }, { authorization: `Bearer ${SECRET}` }]) {
            expect((await run(headers)).status).toBe(401)
        }
        expect(store.data.exchanges).toHaveLength(2)
    })

    it('refuses to run when the secret is missing or too short', async () => {
        const { store } = await prepare()
        for (const secret of [undefined, '', 'short']) {
            const handler = createCleanupHandler({ store, secret, log: () => {} })
            const response = await handler(new Request('http://functions.local/c', { method: 'POST', headers: { 'x-cleanup-secret': secret ?? '' } }))
            expect(response.status).toBe(500)
        }
        expect(store.data.exchanges).toHaveLength(2)
    })
})
