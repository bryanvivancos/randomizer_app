// Test-only helpers shared by the handler and cleanup suites.
import { randomToken } from '../crypto.js'
import { createSecretFriendHandler } from '../handler.js'
import { createMemoryStore } from './memoryStore.js'

export const LINK_KEY = Buffer.alloc(32, 7).toString('base64')
export const ORIGIN = 'http://localhost:5173'
export const PASSWORD = 'regalo-secreto'
export const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4])

export const creation = (overrides = {}, exchange = {}) => ({
    action: 'create',
    requestKey: randomToken(),
    acceptedTerms: true,
    exchange: {
        name: 'Office exchange',
        organizerName: 'Marta',
        eventDate: '2026-12-24',
        budget: 50,
        currency: 'PEN',
        participants: ['Ana', 'Beto', 'Caro'],
        includeOrganizer: false,
        groupName: 'Acme',
        message: 'Bring a smile',
        password: PASSWORD,
        ...exchange,
    },
    logo: null,
    ...overrides,
})

export const setup = (options = {}) => {
    const clock = { time: Date.parse('2026-12-05T12:00:00Z') }
    const now = () => new Date(clock.time)
    const store = createMemoryStore({ now })
    const logs = []
    const handler = createSecretFriendHandler({
        store,
        now,
        linkKey: LINK_KEY,
        allowedOrigins: [ORIGIN],
        passwordIterations: 1000,
        log: (entry) => logs.push(entry),
        ...options,
    })

    const send = async (body, { ip = '203.0.113.7', headers = {}, method = 'POST', raw } = {}) => {
        const response = await handler(new Request('http://functions.local/secret-friend', {
            method,
            headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...headers },
            body: method === 'POST' ? raw ?? JSON.stringify(body) : undefined,
            duplex: 'half',
        }))
        const text = await response.text()
        return { status: response.status, headers: response.headers, text, body: text ? JSON.parse(text) : null }
    }

    const createExchange = async (body = creation()) => {
        const created = await send(body)
        if (created.status !== 201) throw new Error(`creation failed: ${created.text}`)
        const admin = await send({ action: 'admin', adminToken: created.body.adminToken })
        return { adminToken: created.body.adminToken, admin: admin.body }
    }

    return { clock, store, logs, handler, send, createExchange }
}
