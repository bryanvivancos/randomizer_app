import { describe, expect, it, vi } from 'vitest'
import { createSecretFriendApi } from './api'

const BASE = 'https://project.supabase.co'

const respond = (status, body) => ({ ok: status < 300, status, json: async () => body })

const setup = (response) => {
  const fetchImpl = vi.fn(async () => response)
  return { fetchImpl, api: createSecretFriendApi({ baseUrl: `${BASE}/`, fetchImpl }) }
}

const sentBody = (fetchImpl) => JSON.parse(fetchImpl.mock.calls[0][1].body)

describe('secret friend api client', () => {
  it('posts the create action to the Edge Function without credentials or caching', async () => {
    const { api, fetchImpl } = setup(respond(201, { adminToken: 'admin' }))
    const request = { requestKey: 'k', acceptedTerms: true, exchange: { name: 'N' }, logo: null }

    await expect(api.create(request)).resolves.toEqual({ adminToken: 'admin' })

    const [url, options] = fetchImpl.mock.calls[0]
    expect(url).toBe(`${BASE}/functions/v1/secret-friend`)
    expect(options.method).toBe('POST')
    expect(options.cache).toBe('no-store')
    expect(options.credentials).toBe('omit')
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(sentBody(fetchImpl)).toEqual({ action: 'create', ...request })
  })

  it.each([
    ['admin', ['a'], { action: 'admin', adminToken: 'a' }, { exchange: {}, participants: [], totals: {} }],
    ['participant', ['l'], { action: 'participant', linkToken: 'l' }, { exchange: {}, participant: { label: 'Ana' } }],
    ['reveal', ['l', 'secreto'], { action: 'reveal', linkToken: 'l', password: 'secreto' }, { assignedTo: { label: 'Luis' } }],
  ])('sends the %s action', async (method, args, body, success) => {
    const { api, fetchImpl } = setup(respond(200, success))
    await expect(api[method](...args)).resolves.toEqual(success)
    expect(sentBody(fetchImpl)).toEqual(body)
  })

  it.each([
    [400, 'invalid_input', { fields: { name: 'Este campo es obligatorio' } }],
    [401, 'wrong_password', { remainingAttempts: 3 }],
    [404, 'invalid_link', {}],
    [409, 'request_conflict', {}],
    [410, 'expired', {}],
    [413, 'payload_too_large', {}],
    [429, 'too_many_attempts', { retryAfterSeconds: 600 }],
    [429, 'rate_limited', { retryAfterSeconds: 60 }],
    [500, 'server_error', {}],
  ])('turns a %i %s response into an error with its details', async (status, code, details) => {
    const { api } = setup(respond(status, { error: { code, ...details } }))
    await expect(api.admin('a')).rejects.toMatchObject({ code, ...details })
  })

  it.each([
    [429, 'rate_limited'],
    [413, 'payload_too_large'],
    [404, 'server_error'],
    [502, 'server_error'],
  ])('falls back by status when a %i response has no known code', async (status, code) => {
    const { api } = setup({ ok: false, status, json: async () => { throw new SyntaxError('html') } })
    await expect(api.admin('a')).rejects.toMatchObject({ code })
  })

  it('treats an unreadable or unexpected success body as a server error', async () => {
    const { api } = setup(respond(200, { nope: true }))
    await expect(api.create({})).rejects.toMatchObject({ code: 'server_error' })
    await expect(api.reveal('l', 'p')).rejects.toMatchObject({ code: 'server_error' })
  })

  it('reports network failures without leaking the request', async () => {
    const api = createSecretFriendApi({ baseUrl: BASE, fetchImpl: async () => { throw new TypeError('offline') } })
    const error = await api.reveal('token-123', 'secreto').catch((caught) => caught)
    expect(error.code).toBe('network_error')
    expect(`${error.message} ${JSON.stringify(error)}`).not.toMatch(/token-123|secreto/)
  })

  it.each([undefined, '', '   '])('does not call anything when the base URL is %j', async (baseUrl) => {
    const fetchImpl = vi.fn()
    const api = createSecretFriendApi({ baseUrl, fetchImpl })
    await expect(api.admin('a')).rejects.toMatchObject({ code: 'not_configured' })
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})
