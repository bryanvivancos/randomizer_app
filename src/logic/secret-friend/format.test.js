import { describe, expect, it } from 'vitest'
import { formatBudget, formatEventDate } from './format'

describe('exchange formatting', () => {
  it('keeps the calendar day regardless of time zone', () => {
    const text = formatEventDate('2026-12-24')
    expect(text).toContain('24')
    expect(text).toContain('diciembre')
    expect(text).toContain('2026')
  })

  it('shows the budget with its currency code', () => {
    const text = formatBudget(50.5, 'PEN')
    expect(text).toContain('50,50')
    expect(text).toContain('PEN')
  })

  it('does not throw on unexpected values', () => {
    expect(formatEventDate('nope')).toBe('nope')
    expect(formatBudget(5, '')).toBe('5')
  })
})
