import { describe, expect, it } from 'vitest'
import { LIMITS, labelParticipants, normalizeText, parseParticipantList, validateExchange, validateLogoMeta } from './rules.js'

const today = '2026-12-05'
const input = (overrides = {}) => ({
    name: 'Office exchange',
    organizerName: 'Marta',
    eventDate: '2026-12-24',
    budget: 50,
    currency: 'PEN',
    participants: ['Ana', 'Beto', 'Caro'],
    includeOrganizer: false,
    password: 'secret1',
    ...overrides,
})
const errorsFor = (overrides) => validateExchange(input(overrides), { today }).errors
const names = (count) => Array.from({ length: count }, (_, i) => `P${i}`)

describe('normalizeText', () => {
    it('trims, collapses inner whitespace and composes unicode', () => {
        expect(normalizeText('  José \t  Luis ')).toBe('José Luis')
        expect(normalizeText(undefined)).toBe('')
    })
})

describe('normalizeText control characters', () => {
    it('drops control characters and lone surrogates the database cannot store', () => {
        expect(normalizeText('a\u0000b\u0007c')).toBe('abc')
        expect(normalizeText('Ana\ud800')).toBe('Ana')
        expect(normalizeText('Ana \ud83c\udf84')).toBe('Ana \ud83c\udf84')
    })

    it('keeps line breaks in the message but removes other control characters', () => {
        const { value } = validateExchange(input({ message: 'Hola\u0000\r\nMundo\u0007' }), { today })
        expect(value.message).toBe('Hola\nMundo')
    })
})

describe('parseParticipantList', () => {
    it('splits lines, normalizes them and drops blank ones', () => {
        expect(parseParticipantList(' Ana \r\n\n   \nBeto  Paz')).toEqual(['Ana', 'Beto Paz'])
    })
})

describe('labelParticipants', () => {
    it('numbers names that repeat ignoring case and keeps unique ones', () => {
        expect(labelParticipants(['Ana', 'Beto', 'ana'])).toEqual(['Ana (1)', 'Beto', 'ana (2)'])
    })

    it('never produces the same label twice', () => {
        const labels = labelParticipants(['Ana', 'Ana', 'Ana (1)'])
        expect(new Set(labels).size).toBe(3)
    })
})

describe('validateExchange', () => {
    it('accepts a complete exchange and returns normalized values', () => {
        const { value, errors } = validateExchange(input({ name: '  Office   exchange ', participants: [' Ana', 'Ana ', 'Caro', ' '] }), { today })
        expect(errors).toEqual({})
        expect(value).toMatchObject({ name: 'Office exchange', participants: ['Ana', 'Ana', 'Caro'], groupName: '', message: '' })
    })

    it('adds the organizer as the first participant when requested', () => {
        const { value } = validateExchange(input({ participants: ['Ana', 'Beto'], includeOrganizer: true }), { today })
        expect(value.participants).toEqual(['Marta', 'Ana', 'Beto'])
    })

    it('enforces between 3 and 100 participants', () => {
        expect(errorsFor({ participants: names(2) }).participants).toBeTruthy()
        expect(errorsFor({ participants: names(3) }).participants).toBeUndefined()
        expect(errorsFor({ participants: names(100) }).participants).toBeUndefined()
        expect(errorsFor({ participants: names(101) }).participants).toBeTruthy()
        expect(errorsFor({ participants: names(100), includeOrganizer: true }).participants).toBeTruthy()
    })

    it('requires the mandatory fields', () => {
        const errors = errorsFor({ name: ' ', organizerName: '', eventDate: '', budget: '', currency: '', participants: [], password: '' })
        expect(Object.keys(errors).sort()).toEqual(['budget', 'currency', 'eventDate', 'name', 'organizerName', 'participants', 'password'])
    })

    it('rejects wrong types without throwing', () => {
        const { errors } = validateExchange({ name: 5, participants: 'Ana', budget: {}, eventDate: 3 }, { today })
        expect(errors.name).toBeTruthy()
        expect(errors.participants).toBeTruthy()
        expect(validateExchange(null, { today }).errors.name).toBeTruthy()
    })

    it('rejects past, impossible and far future dates', () => {
        expect(errorsFor({ eventDate: '2026-12-04' }).eventDate).toBeTruthy()
        expect(errorsFor({ eventDate: '2027-02-30' }).eventDate).toBeTruthy()
        expect(errorsFor({ eventDate: '2029-01-01' }).eventDate).toBeTruthy()
        expect(errorsFor({ eventDate: '2028-12-31' }).eventDate).toBeTruthy()
        expect(errorsFor({ eventDate: '2028-12-05' }).eventDate).toBeUndefined()
        expect(errorsFor({ eventDate: today }).eventDate).toBeUndefined()
    })

    it('rejects non positive, non finite, oversized or over precise budgets', () => {
        for (const budget of [0, -1, Infinity, NaN, 1e12, 10.001, 1e-9, 0.004]) expect(errorsFor({ budget }).budget).toBeTruthy()
        expect(errorsFor({ budget: 19.99 }).budget).toBeUndefined()
    })

    it('requires a password of at least 6 characters', () => {
        expect(errorsFor({ password: '12345' }).password).toBeTruthy()
        expect(errorsFor({ password: '123456' }).password).toBeUndefined()
        expect(errorsFor({ password: 'x'.repeat(LIMITS.passwordMax + 1) }).password).toBeTruthy()
    })

    it('limits text lengths', () => {
        expect(errorsFor({ participants: ['a'.repeat(LIMITS.personNameMax + 1), 'b', 'c'] }).participants).toBeTruthy()
        expect(errorsFor({ groupName: 'g'.repeat(LIMITS.groupNameMax + 1) }).groupName).toBeTruthy()
        expect(errorsFor({ message: 'm'.repeat(LIMITS.messageMax + 1) }).message).toBeTruthy()
    })
})

describe('validateLogoMeta', () => {
    it('accepts supported images up to the given size', () => {
        expect(validateLogoMeta({ type: 'image/png', size: LIMITS.logoInputMaxBytes }, LIMITS.logoInputMaxBytes)).toBe('')
        expect(validateLogoMeta({ type: 'image/svg+xml', size: 10 }, LIMITS.logoInputMaxBytes)).toBeTruthy()
        expect(validateLogoMeta({ type: 'image/png', size: LIMITS.logoInputMaxBytes + 1 }, LIMITS.logoInputMaxBytes)).toBeTruthy()
    })
})
