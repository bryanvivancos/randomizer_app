import { describe, expect, it } from 'vitest'
import { buildExchange, createRequestKey, createRequestKeeper, parseBudget, todayIso } from './createRequest'

const form = {
  name: '  Navidad   2026 ',
  organizerName: ' Ana ',
  eventDate: '2026-12-20',
  budget: '50,5',
  currency: 'PEN',
  participants: ' Luis \n\nMaría   José\nPedro',
  includeOrganizer: true,
  groupName: '',
  message: ' Hola \n a todos ',
  password: 'secreto1',
}

const options = { today: '2026-12-05' }

describe('buildExchange', () => {
  it('builds the contract payload with normalized values and the organizer left out of the list', () => {
    const { exchange, errors, participants } = buildExchange(form, options)
    expect(errors).toEqual({})
    expect(exchange).toEqual({
      name: 'Navidad 2026',
      organizerName: 'Ana',
      eventDate: '2026-12-20',
      budget: 50.5,
      currency: 'PEN',
      participants: ['Luis', 'María José', 'Pedro'],
      includeOrganizer: true,
      groupName: '',
      message: 'Hola \n a todos',
      password: 'secreto1',
    })
    expect(participants).toEqual(['Ana', 'Luis', 'María José', 'Pedro'])
  })

  it('reports the shared validation errors', () => {
    const { errors } = buildExchange({ ...form, includeOrganizer: false, participants: 'Luis\nPedro', budget: '' }, options)
    expect(Object.keys(errors).sort()).toEqual(['budget', 'participants'])
  })
})

describe('parseBudget', () => {
  it.each([['50', 50], [' 50.25 ', 50.25], ['0,5', 0.5]])('reads %j', (raw, value) => {
    expect(parseBudget(raw)).toBe(value)
  })

  it.each(['', 'abc', '1,000', '1.000,50', '-5', '1e3'])('rejects the ambiguous or invalid %j', (raw) => {
    expect(parseBudget(raw)).toBeNaN()
  })
})

describe('todayIso', () => {
  it('uses the local calendar date', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('request keys', () => {
  it('encodes 32 random bytes as 43 base64url characters', () => {
    expect(createRequestKey((bytes) => bytes.fill(251))).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(createRequestKey()).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(createRequestKey()).not.toBe(createRequestKey())
  })

  it('reuses the key for an identical payload and renews it when the payload changes', () => {
    const keeper = createRequestKeeper()
    const { exchange } = buildExchange(form, options)
    const first = keeper.requestFor(exchange, null)
    expect(first).toMatchObject({ acceptedTerms: true, exchange, logo: null })
    expect(keeper.requestFor({ ...exchange }, null).requestKey).toBe(first.requestKey)

    const changed = keeper.requestFor({ ...exchange, name: 'Otro' }, null)
    expect(changed.requestKey).not.toBe(first.requestKey)
    const withLogo = keeper.requestFor({ ...exchange, name: 'Otro' }, { type: 'image/png', data: 'AAAA' })
    expect(withLogo.requestKey).not.toBe(changed.requestKey)
  })

  it('renews the key after a reset', () => {
    const keeper = createRequestKeeper()
    const first = keeper.requestFor({ name: 'a' }, null)
    keeper.reset()
    expect(keeper.requestFor({ name: 'a' }, null).requestKey).not.toBe(first.requestKey)
  })
})
