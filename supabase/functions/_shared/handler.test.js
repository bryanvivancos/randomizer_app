import { describe, expect, it, vi } from 'vitest'
import { randomToken } from './crypto.js'
import { isValidDraw } from './draw.js'
import { LINK_KEY, ORIGIN, PASSWORD, PNG, creation, setup } from './testing/fixtures.js'

const logoOf = (bytes, type = 'image/png') => ({ type, data: Buffer.from(bytes).toString('base64') })

describe('create', () => {
    it('stores the exchange and a valid draw, and returns only the admin token', async () => {
        const { send, store } = setup()
        const response = await send(creation())
        expect(response.status).toBe(201)
        expect(Object.keys(response.body)).toEqual(['adminToken'])
        expect(response.body.adminToken).toMatch(/^[A-Za-z0-9_-]{43}$/)

        const [exchange] = store.data.exchanges
        const ids = exchange.participants.map((p) => p.id)
        expect(new Set(ids).size).toBe(3)
        expect(isValidDraw(ids, exchange.assignments)).toBe(true)
        expect(exchange.expiresAt).toBe('2027-01-24T00:00:00.000Z')
    })

    it('never stores tokens or the password in clear text', async () => {
        const { store, createExchange } = setup()
        const body = creation()
        const { adminToken, admin } = await createExchange(body)
        const dump = JSON.stringify(store.data.exchanges)
        for (const secret of [adminToken, body.requestKey, PASSWORD, ...admin.participants.map((p) => p.linkToken)]) {
            expect(dump).not.toContain(secret)
        }
    })

    it('labels duplicate names and puts the organizer first when included', async () => {
        const { createExchange } = setup()
        const { admin } = await createExchange(creation({}, { participants: [' ana ', 'Ana'], includeOrganizer: true, organizerName: 'Ana' }))
        expect(admin.participants.map((p) => p.label)).toEqual(['Ana (1)', 'ana (2)', 'Ana (3)'])
        expect(new Set(admin.participants.map((p) => p.id)).size).toBe(3)
        expect(new Set(admin.participants.map((p) => p.linkToken)).size).toBe(3)
    })

    it('enforces participant limits and reports field messages', async () => {
        const { send, store } = setup()
        const names = (n) => Array.from({ length: n }, (_, i) => `P${i}`)
        for (const participants of [names(2), names(101)]) {
            const response = await send(creation({}, { participants }))
            expect(response.status).toBe(400)
            expect(response.body.error.code).toBe('invalid_input')
            expect(response.body.error.fields.participants).toBeTruthy()
        }
        expect((await send(creation({}, { participants: names(100) }))).status).toBe(201)
        expect(store.data.exchanges).toHaveLength(1)
    })

    it('requires accepted terms, a well formed request key and a valid password', async () => {
        const { send } = setup()
        expect((await send(creation({ acceptedTerms: 'yes' }))).body.error.fields.acceptedTerms).toBeTruthy()
        expect((await send(creation({ requestKey: 'abc' }))).body.error.code).toBe('invalid_input')
        expect((await send(creation({}, { password: '12345' }))).body.error.fields.password).toBeTruthy()
        expect((await send(creation({ exchange: null }))).status).toBe(400)
    })

    it('tolerates time zones by accepting yesterday in UTC but nothing older', async () => {
        const { send } = setup()
        expect((await send(creation({}, { eventDate: '2026-12-04' }))).status).toBe(201)
        expect((await send(creation({}, { eventDate: '2026-12-03' }))).body.error.fields.eventDate).toBeTruthy()
    })

    it('replays the same key and payload with the same result', async () => {
        const { send, store } = setup()
        const body = creation()
        const first = await send(body)
        const second = await send(body)
        expect(second.status).toBe(201)
        expect(second.body).toEqual(first.body)
        expect(store.data.exchanges).toHaveLength(1)
    })

    it('reports a conflict when the same key carries a different payload', async () => {
        const { send, store } = setup()
        const body = creation()
        await send(body)
        for (const changed of [
            { ...body, exchange: { ...body.exchange, name: 'Other' } },
            { ...body, exchange: { ...body.exchange, password: 'another-password' } },
            { ...body, logo: logoOf(PNG) },
        ]) {
            const response = await send(changed)
            expect(response.status).toBe(409)
            expect(response.body).toEqual({ error: { code: 'request_conflict' } })
        }
        expect(store.data.exchanges).toHaveLength(1)
    })

    it('creates a single exchange for simultaneous identical requests and removes extra logos', async () => {
        const { send, store } = setup()
        const body = creation({ logo: logoOf(PNG) })
        const responses = await Promise.all(Array.from({ length: 8 }, () => send(body)))
        expect(responses.map((r) => r.status)).toEqual(Array(8).fill(201))
        expect(new Set(responses.map((r) => r.body.adminToken)).size).toBe(1)
        expect(store.data.exchanges).toHaveLength(1)
        expect([...store.data.logos.keys()]).toEqual([store.data.exchanges[0].logoPath])
    })

    it('limits creations to 5 per hour and 20 per day per IP', async () => {
        const { send, clock } = setup()
        for (let i = 0; i < 5; i += 1) expect((await send(creation())).status).toBe(201)
        const limited = await send(creation())
        expect(limited.status).toBe(429)
        expect(limited.body.error.code).toBe('rate_limited')
        expect(limited.body.error.retryAfterSeconds).toBeGreaterThan(0)
        expect((await send(creation(), { ip: '198.51.100.9' })).status).toBe(201)

        for (let batch = 0; batch < 3; batch += 1) {
            clock.time += 61 * 60_000
            for (let i = 0; i < 5; i += 1) expect((await send(creation())).status).toBe(201)
        }
        clock.time += 61 * 60_000
        expect((await send(creation())).status).toBe(429)
    })

    it('does not consume quota for replays or invalid input', async () => {
        const { send } = setup()
        const body = creation()
        for (let i = 0; i < 8; i += 1) {
            expect((await send(body)).status).toBe(201)
            expect((await send(creation({}, { name: '' }))).status).toBe(400)
        }
        for (let i = 0; i < 4; i += 1) expect((await send(creation())).status).toBe(201)
    })

    it('shares one IPv6 quota across a /64 network', async () => {
        const { send } = setup()
        for (let i = 1; i <= 5; i += 1) await send(creation(), { ip: `2001:db8:1:2::${i}` })
        expect((await send(creation(), { ip: '2001:0db8:0001:0002:ffff::1' })).status).toBe(429)
        expect((await send(creation(), { ip: '2001:db8:1:3::1' })).status).toBe(201)
    })
})

describe('logo', () => {
    it('stores a valid logo and returns a signed URL', async () => {
        const { createExchange, store, clock } = setup()
        const { admin } = await createExchange(creation({ logo: logoOf(PNG) }))
        const [[path, logo]] = [...store.data.logos]
        expect(path).toMatch(/^[0-9a-f-]{36}\.png$/)
        expect(logo.type).toBe('image/png')
        expect(admin.exchange.logoUrl).toContain(path)
        // The browser renews the URL before this moment
        expect(admin.exchange.logoUrlExpiresAt).toBe(new Date(clock.time + 600_000).toISOString())
    })

    it('reports no URL expiry when there is no logo', async () => {
        const { createExchange } = setup()
        const { admin } = await createExchange(creation())
        expect(admin.exchange.logoUrl).toBeNull()
        expect(admin.exchange.logoUrlExpiresAt).toBeNull()
    })

    it('accepts JPEG and WebP signatures', async () => {
        const { send } = setup()
        const jpeg = [0xff, 0xd8, 0xff, 0xe0, 1, 2]
        const webp = Buffer.from('RIFF\x01\x00\x00\x00WEBPVP8 ', 'latin1')
        expect((await send(creation({ logo: logoOf(jpeg, 'image/jpeg') }))).status).toBe(201)
        expect((await send(creation({ logo: logoOf(webp, 'image/webp') }))).status).toBe(201)
    })

    it('rejects wrong signatures, mismatched types, unsupported types, bad base64 and oversized files', async () => {
        const { send, store } = setup()
        const oversized = Buffer.concat([PNG, Buffer.alloc(512 * 1024)])
        for (const logo of [
            logoOf([1, 2, 3, 4, 5, 6, 7, 8]),
            logoOf(PNG, 'image/jpeg'),
            logoOf(PNG, 'image/svg+xml'),
            { type: 'image/png', data: 'not base64!' },
            { type: 'image/png', data: '' },
            logoOf(oversized),
            'logo',
        ]) {
            const response = await send(creation({ logo }))
            expect(response.status).toBe(400)
            expect(response.body.error.fields.logo).toBeTruthy()
        }
        expect(store.data.logos.size).toBe(0)
        expect(store.data.exchanges).toHaveLength(0)
    })

    it('removes the uploaded logo when the creation fails', async () => {
        const { send, store, logs } = setup()
        store.createExchange = async () => {
            throw new Error(`database down ${PASSWORD}`)
        }
        const response = await send(creation({ logo: logoOf(PNG) }))
        expect(response.status).toBe(500)
        expect(response.body).toEqual({ error: { code: 'server_error' } })
        expect(store.data.logos.size).toBe(0)
        expect(JSON.stringify(logs)).not.toContain(PASSWORD)
    })

    it('keeps the logo when the exchange was committed but the response was lost', async () => {
        const { send, store } = setup()
        const create = store.createExchange
        store.createExchange = async (input) => {
            await create(input)
            throw new Error('connection reset')
        }
        const body = creation({ logo: logoOf(PNG) })
        expect((await send(body)).status).toBe(500)
        expect(store.data.logos.size).toBe(1)
        expect((await send(body)).status).toBe(201)
    })

    it('still serves the exchange when the logo cannot be signed', async () => {
        const { createExchange, store } = setup()
        store.signLogoUrl = async () => {
            throw new Error('storage down')
        }
        const { admin } = await createExchange(creation({ logo: logoOf(PNG) }))
        expect(admin.exchange.logoUrl).toBeNull()
    })
})

describe('admin', () => {
    it('returns the exchange, progress and individual links without assignments or secrets', async () => {
        const { createExchange, send } = setup()
        const { adminToken } = await createExchange()
        const response = await send({ action: 'admin', adminToken })
        expect(response.status).toBe(200)
        expect(response.body.exchange).toEqual({
            name: 'Office exchange',
            organizerName: 'Marta',
            eventDate: '2026-12-24',
            budget: 50,
            currency: 'PEN',
            groupName: 'Acme',
            message: 'Bring a smile',
            logoUrl: null,
            logoUrlExpiresAt: null,
        })
        expect(response.body.totals).toEqual({ total: 3, revealed: 0, pending: 3 })
        for (const participant of response.body.participants) {
            expect(Object.keys(participant).sort()).toEqual(['id', 'label', 'linkToken', 'revealedAt'])
        }
        expect(response.text).not.toMatch(/assign|password|receiver|hash|cipher/i)
    })

    it('rejects unknown, malformed and participant tokens', async () => {
        const { createExchange, send } = setup()
        const { admin } = await createExchange()
        for (const adminToken of [randomToken(), 'abc', undefined, admin.participants[0].linkToken]) {
            const response = await send({ action: 'admin', adminToken })
            expect(response.status).toBe(404)
            expect(response.body).toEqual({ error: { code: 'invalid_link' } })
        }
    })
})

describe('participant', () => {
    it('returns the public exchange data and the own label only', async () => {
        const { createExchange, send } = setup()
        const { admin } = await createExchange()
        const response = await send({ action: 'participant', linkToken: admin.participants[1].linkToken })
        expect(response.body).toEqual({
            exchange: { name: 'Office exchange', eventDate: '2026-12-24', budget: 50, currency: 'PEN', groupName: 'Acme', message: 'Bring a smile', logoUrl: null, logoUrlExpiresAt: null },
            participant: { label: 'Beto' },
        })
    })

    it('rejects unknown and admin tokens', async () => {
        const { createExchange, send } = setup()
        const { adminToken } = await createExchange()
        for (const linkToken of [randomToken(), adminToken, 42]) {
            expect((await send({ action: 'participant', linkToken })).status).toBe(404)
        }
    })
})

describe('reveal', () => {
    const prepare = async () => {
        const context = setup()
        const created = await context.createExchange()
        const [first, second] = created.admin.participants
        const reveal = (password = PASSWORD, options, linkToken = first.linkToken) => context.send({ action: 'reveal', linkToken, password }, options)
        return { ...context, ...created, first, second, reveal }
    }

    it('returns only the label of the stored assignment', async () => {
        const { reveal, store, first } = await prepare()
        const response = await reveal()
        const [exchange] = store.data.exchanges
        const { receiverId } = exchange.assignments.find((a) => a.giverId === first.id)
        expect(response.status).toBe(200)
        expect(response.body).toEqual({ assignedTo: { label: exchange.participants.find((p) => p.id === receiverId).label } })
    })

    it('caps failures per link across all addresses at 20 per hour', async () => {
        const { reveal, second, clock } = await prepare()
        for (let i = 0; i < 20; i += 1) {
            const response = await reveal('wrong-password', { ip: `198.51.100.${i}` })
            expect(response.status).toBe(401)
        }
        const blocked = await reveal(PASSWORD, { ip: '203.0.113.77' })
        expect(blocked.status).toBe(429)
        expect(blocked.body.error.code).toBe('too_many_attempts')
        expect(blocked.body.error.retryAfterSeconds).toBeGreaterThan(900)
        // Other links of the same exchange are not affected
        expect((await reveal(PASSWORD, undefined, second.linkToken)).status).toBe(200)
        clock.time += 60 * 60_000 + 1000
        expect((await reveal(PASSWORD, { ip: '203.0.113.77' })).status).toBe(200)
    })

    it('reports the lower remaining count when the link cap is closer than the address cap', async () => {
        const { reveal } = await prepare()
        for (let i = 0; i < 17; i += 1) await reveal('wrong-password', { ip: `198.51.100.${i}` })
        const response = await reveal('wrong-password', { ip: '203.0.113.5' })
        expect(response.body).toEqual({ error: { code: 'wrong_password', remainingAttempts: 2 } })
    })

    it('records the first reveal and never overwrites it', async () => {
        const { reveal, send, adminToken, clock } = await prepare()
        const firstResult = await reveal()
        const firstAt = new Date(clock.time).toISOString()
        clock.time += 86_400_000
        expect((await reveal()).body).toEqual(firstResult.body)
        const { body } = await send({ action: 'admin', adminToken })
        expect(body.participants[0].revealedAt).toBe(firstAt)
        expect(body.totals).toEqual({ total: 3, revealed: 1, pending: 2 })
    })

    it('allows 5 failures per 15 minutes for each link and IP', async () => {
        const { reveal, second, clock, send, adminToken } = await prepare()
        for (let remaining = 4; remaining >= 0; remaining -= 1) {
            const response = await reveal('wrong-password')
            expect(response.status).toBe(401)
            expect(response.body).toEqual({ error: { code: 'wrong_password', remainingAttempts: remaining } })
        }
        const blocked = await reveal()
        expect(blocked.status).toBe(429)
        expect(blocked.body).toEqual({ error: { code: 'too_many_attempts', retryAfterSeconds: 900 } })
        expect(blocked.headers.get('retry-after')).toBe('900')
        expect((await send({ action: 'admin', adminToken })).body.totals.revealed).toBe(0)

        expect((await reveal(PASSWORD, { ip: '198.51.100.9' })).status).toBe(200)
        expect((await reveal(PASSWORD, undefined, second.linkToken)).status).toBe(200)
        clock.time += 15 * 60_000 + 1000
        expect((await reveal()).status).toBe(200)
    })

    it('does not count successful reveals', async () => {
        const { reveal } = await prepare()
        for (let i = 0; i < 12; i += 1) expect((await reveal()).status).toBe(200)
    })

    it('never lets concurrent guesses exceed the limit', async () => {
        const { reveal } = await prepare()
        const responses = await Promise.all(Array.from({ length: 25 }, () => reveal('wrong-password')))
        const statuses = responses.map((r) => r.status)
        expect(statuses.filter((s) => s === 401)).toHaveLength(5)
        expect(statuses.filter((s) => s === 429)).toHaveLength(20)
    })

    it('rejects a missing or oversized password without using an attempt', async () => {
        const { reveal } = await prepare()
        for (const password of ['', 'x'.repeat(129), 123456]) {
            const response = await reveal(password)
            expect(response.status).toBe(400)
            expect(response.body.error.fields.password).toBeTruthy()
        }
        expect((await reveal('wrong-password')).body.error.remainingAttempts).toBe(4)
    })

    it('accepts the password in any unicode normalization form', async () => {
        const { createExchange, send } = setup()
        const { admin } = await createExchange(creation({}, { password: 'contraseña' }))
        const response = await send({ action: 'reveal', linkToken: admin.participants[0].linkToken, password: 'contraseña' })
        expect(response.status).toBe(200)
    })

    it('rejects unknown links', async () => {
        const { reveal } = await prepare()
        expect((await reveal(PASSWORD, undefined, randomToken())).status).toBe(404)
    })
})

describe('expiry', () => {
    it('serves links through day 30 after the event and reports expired afterwards', async () => {
        const { createExchange, send, clock } = setup()
        const { adminToken, admin } = await createExchange()
        const { linkToken } = admin.participants[0]
        const requests = [{ action: 'admin', adminToken }, { action: 'participant', linkToken }, { action: 'reveal', linkToken, password: PASSWORD }]

        clock.time = Date.parse('2027-01-23T23:59:59Z')
        for (const request of requests) expect((await send(request)).status).toBe(200)

        clock.time = Date.parse('2027-01-24T00:00:00Z')
        for (const request of requests) {
            const response = await send(request)
            expect(response.status).toBe(410)
            expect(response.body).toEqual({ error: { code: 'expired' } })
        }
    })
})

describe('HTTP behaviour', () => {
    it('marks every response as uncacheable', async () => {
        const { send } = setup()
        const responses = [
            await send(creation()),
            await send({ action: 'admin', adminToken: 'x' }),
            await send({ action: 'nope' }),
            await send(null, { method: 'GET' }),
            await send(null, { method: 'OPTIONS', headers: { origin: ORIGIN } }),
        ]
        for (const response of responses) expect(response.headers.get('cache-control')).toBe('no-store')
    })

    it('allows only configured origins', async () => {
        const { send, store } = setup()
        const preflight = await send(null, { method: 'OPTIONS', headers: { origin: ORIGIN } })
        expect(preflight.status).toBe(204)
        expect(preflight.headers.get('access-control-allow-origin')).toBe(ORIGIN)
        expect(preflight.headers.get('access-control-allow-headers')).toContain('content-type')

        const allowed = await send(creation(), { headers: { origin: ORIGIN } })
        expect(allowed.headers.get('access-control-allow-origin')).toBe(ORIGIN)

        const foreign = await send(creation(), { headers: { origin: 'https://evil.example' } })
        expect(foreign.status).toBe(400)
        expect(foreign.headers.get('access-control-allow-origin')).toBeNull()
        expect(store.data.exchanges).toHaveLength(1)
    })

    it('rejects unknown actions, other methods and malformed JSON', async () => {
        const { send } = setup()
        for (const response of [
            await send({ action: 'assignments' }),
            await send({ action: '__proto__' }),
            await send(null),
            await send(undefined, { raw: '{oops' }),
            await send(null, { method: 'GET' }),
        ]) {
            expect(response.status).toBe(400)
            expect(response.body.error.code).toBe('invalid_input')
        }
    })

    it('rejects bodies over 1 MB, declared or streamed', async () => {
        const { send, store } = setup()
        const declared = await send(undefined, { raw: 'x', headers: { 'content-length': String(2 ** 21) } })
        expect(declared.status).toBe(413)
        expect(declared.body).toEqual({ error: { code: 'payload_too_large' } })
        const oversized = await send(creation({ padding: 'x'.repeat(1024 * 1024) }))
        expect(oversized.status).toBe(413)
        expect(store.data.exchanges).toHaveLength(0)
    })

    it('consumes a moderately oversized upload but cancels an endless one', async () => {
        const { send } = setup()
        const streamOf = (chunks) => {
            const state = { pulled: 0, cancel: vi.fn() }
            state.stream = new ReadableStream({
                pull(controller) {
                    if (state.pulled === chunks) return controller.close()
                    state.pulled += 1
                    controller.enqueue(new Uint8Array(64 * 1024))
                },
                cancel: state.cancel,
            })
            return state
        }

        const moderate = streamOf(32)
        expect((await send(undefined, { raw: moderate.stream })).status).toBe(413)
        expect(moderate.pulled).toBe(32)

        const endless = streamOf(Infinity)
        expect((await send(undefined, { raw: endless.stream })).status).toBe(413)
        expect(endless.cancel).toHaveBeenCalled()
        expect(endless.pulled).toBeLessThan(100)
    })

    it('answers server_error without details when the configuration is broken', async () => {
        const { send, logs } = setup({ linkKey: 'nope' })
        const response = await send(creation())
        expect(response.status).toBe(500)
        expect(response.body).toEqual({ error: { code: 'server_error' } })
        expect(JSON.stringify(logs)).not.toContain(PASSWORD)
    })

    it('does not log request contents', async () => {
        const { send, store, logs } = setup()
        const token = randomToken()
        store.getParticipant = async () => {
            throw new Error(`boom ${token} ${PASSWORD} ${LINK_KEY}`)
        }
        await send({ action: 'reveal', linkToken: token, password: PASSWORD })
        expect(logs).toHaveLength(1)
        for (const secret of [token, PASSWORD, LINK_KEY]) expect(JSON.stringify(logs)).not.toContain(secret)
    })
})
