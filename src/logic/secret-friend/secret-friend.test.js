import { describe, expect, it } from 'vitest'
import { asignSecretFriend, validateInputs } from './secret-friend'

describe('asignSecretFriend', () => {
  it('returns isEmpty for an empty or blank-lines-only input', () => {
    const expected = { asigns: null, isEmpty: true, hasLessThanThree: false }
    expect(asignSecretFriend({ participants: '' })).toEqual(expected)
    expect(asignSecretFriend({ participants: '\n\n' })).toEqual(expected)
  })

  it('flags fewer than three participants', () => {
    for (const participants of ['Ana', 'Ana\nBeto', 'Ana\n\nBeto\n']) {
      const res = asignSecretFriend({ participants })
      expect(res.hasLessThanThree).toBe(true)
      expect(res.asigns).toBeNull()
    }
  })

  it('assigns a derangement for 3 to 8 participants', () => {
    for (let n = 3; n <= 8; n++) {
      const names = Array.from({ length: n }, (_, i) => `P${i}`)
      for (let run = 0; run < 200; run++) {
        const res = asignSecretFriend({ participants: names.join('\n') })
        expect(res.isEmpty).toBe(false)
        expect(res.hasLessThanThree).toBe(false)
        expect(Object.keys(res.asigns).sort()).toEqual([...names].sort())
        expect([...Object.values(res.asigns)].sort()).toEqual([...names].sort())
        for (const [giver, receiver] of Object.entries(res.asigns)) {
          expect(receiver).not.toBe(giver)
        }
      }
    }
  })

  it('ignores blank lines and handles CRLF', () => {
    const res = asignSecretFriend({ participants: 'Ana\r\n\r\nBeto\n\nCarla\r\n' })
    expect(Object.keys(res.asigns).sort()).toEqual(['Ana', 'Beto', 'Carla'])
  })
})

describe('validateInputs', () => {
  const valid = {
    participants: 'Ana\nBeto\nCarla',
    bucket: { amount: 20 },
    organizer: { input: 'Org' },
    eventDate: { date: '2026-12-24' },
  }
  const REQUIRED = 'Este campo es obligatorio'

  it('reports no errors with valid input', () => {
    expect(validateInputs(valid)).toEqual({
      hasError: false,
      errorMessages: { secretFriend: null, bucket: null, organizer: null, eventDate: null },
    })
  })

  it('requires participants', () => {
    const { hasError, errorMessages } = validateInputs({ ...valid, participants: '' })
    expect(hasError).toBe(true)
    expect(errorMessages.secretFriend).toBe(REQUIRED)
  })

  it('requires at least three participants', () => {
    const { hasError, errorMessages } = validateInputs({ ...valid, participants: 'Ana\nBeto' })
    expect(hasError).toBe(true)
    expect(errorMessages.secretFriend).toBe('Ingrese de 3 a más participantes para jugar')
  })

  it('requires a positive numeric bucket amount', () => {
    for (const amount of [null, undefined, 0, -5, '20']) {
      const { hasError, errorMessages } = validateInputs({ ...valid, bucket: { amount } })
      expect(hasError).toBe(true)
      expect(errorMessages.bucket).toBe(REQUIRED)
    }
  })

  it('requires a non-blank organizer', () => {
    for (const input of ['', '   ']) {
      const { hasError, errorMessages } = validateInputs({ ...valid, organizer: { input } })
      expect(hasError).toBe(true)
      expect(errorMessages.organizer).toBe(REQUIRED)
    }
  })

  it('requires an event date', () => {
    const { hasError, errorMessages } = validateInputs({ ...valid, eventDate: { date: undefined } })
    expect(hasError).toBe(true)
    expect(errorMessages.eventDate).toBe(REQUIRED)
  })

  it('reports every error at once', () => {
    const { hasError, errorMessages } = validateInputs({
      participants: '',
      bucket: { amount: null },
      organizer: { input: '' },
      eventDate: {},
    })
    expect(hasError).toBe(true)
    expect(Object.values(errorMessages).every((m) => m === REQUIRED)).toBe(true)
  })
})
