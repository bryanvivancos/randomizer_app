import { describe, expect, it } from 'vitest'
import { errorMessage, formatWait, isDeadLink } from './errorCopy'

const codes = [
  'invalid_input', 'wrong_password', 'invalid_link', 'request_conflict', 'expired',
  'payload_too_large', 'too_many_attempts', 'rate_limited', 'server_error', 'network_error', 'not_configured',
]

describe('error copy', () => {
  it('has a distinct Spanish message for every code', () => {
    expect(new Set(codes.map((code) => errorMessage({ code }))).size).toBe(codes.length)
  })

  it('falls back to the server error message for unknown failures', () => {
    expect(errorMessage(new Error('boom'))).toBe(errorMessage({ code: 'server_error' }))
    expect(errorMessage({ code: 'toString' })).toBe(errorMessage({ code: 'server_error' }))
  })

  it('tells how many password attempts remain', () => {
    expect(errorMessage({ code: 'wrong_password', remainingAttempts: 3 })).toContain('Te quedan 3 intentos')
    expect(errorMessage({ code: 'wrong_password', remainingAttempts: 1 })).toContain('Te queda 1 intento.')
    expect(errorMessage({ code: 'wrong_password', remainingAttempts: 0 })).toContain('No te quedan intentos')
  })

  it.each(['too_many_attempts', 'rate_limited'])('tells when to retry after %s', (code) => {
    expect(errorMessage({ code, retryAfterSeconds: 600 })).toContain('en 10 minutos')
    expect(errorMessage({ code })).toContain('más tarde')
  })

  it('mentions expiry for dead links', () => {
    expect(errorMessage({ code: 'invalid_link' })).toMatch(/venci/)
    expect(errorMessage({ code: 'expired' })).toMatch(/venci/)
    expect(isDeadLink({ code: 'invalid_link' })).toBe(true)
    expect(isDeadLink({ code: 'expired' })).toBe(true)
    expect(isDeadLink({ code: 'network_error' })).toBe(false)
  })

  it.each([[1, '1 segundo'], [45, '45 segundos'], [60, '1 minuto'], [61, '2 minutos'], [3600, '1 hora'], [86400, '24 horas']])(
    'formats a wait of %i seconds', (seconds, text) => {
      expect(formatWait(seconds)).toBe(text)
    })
})
