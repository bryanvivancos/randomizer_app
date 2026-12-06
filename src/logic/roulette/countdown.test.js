import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_PREFERENCE,
  parsePositiveInteger,
  parsePreference,
  preferenceSeconds,
  startCountdown,
} from './countdown'

describe('parsePositiveInteger', () => {
  it('accepts positive whole numbers', () => {
    expect(parsePositiveInteger('1')).toBe(1)
    expect(parsePositiveInteger(' 12 ')).toBe(12)
  })

  it.each(['', ' ', '0', '-1', '1.5', '1,5', 'abc', '2abc', '1e3', '9'.repeat(30)])('rejects %j', (value) => {
    expect(parsePositiveInteger(value)).toBeNull()
  })
})

describe('countdown preference', () => {
  it('defaults to 3 seconds', () => {
    expect(preferenceSeconds(parsePreference(null))).toBe(3)
  })

  it('restores a stored preference', () => {
    expect(preferenceSeconds(parsePreference('{"mode":"5","custom":""}'))).toBe(5)
    expect(preferenceSeconds(parsePreference('{"mode":"custom","custom":"12"}'))).toBe(12)
  })

  it.each(['not json', 'null', '7', '{"mode":"9"}', '{"mode":"custom","custom":4}'])(
    'falls back safely for %j',
    (raw) => {
      const preference = parsePreference(raw)
      expect(['3', 'custom']).toContain(preference.mode)
      expect(typeof preference.custom).toBe('string')
    },
  )

  it('has no duration for an invalid custom value', () => {
    expect(preferenceSeconds({ ...DEFAULT_PREFERENCE, mode: 'custom', custom: '0' })).toBeNull()
  })
})

describe('startCountdown', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it.each([3, 5, 8])('reports every remaining second of a %i second countdown down to zero', (seconds) => {
    const onTick = vi.fn()
    startCountdown(seconds, onTick)
    vi.advanceTimersByTime(seconds * 1000 - 1)
    expect(onTick).not.toHaveBeenCalledWith(0)
    vi.advanceTimersByTime(1)
    expect(onTick.mock.calls.map(([n]) => n)).toEqual(Array.from({ length: seconds }, (_, i) => seconds - 1 - i))
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops ticking and leaves no timer behind once cancelled', () => {
    const onTick = vi.fn()
    const cancel = startCountdown(5, onTick)
    vi.advanceTimersByTime(1000)
    cancel()
    vi.advanceTimersByTime(10000)
    expect(onTick).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('catches up when timers are delayed (background tab)', () => {
    const onTick = vi.fn()
    startCountdown(5, onTick)
    vi.setSystemTime(Date.now() + 60000)
    vi.advanceTimersByTime(1000)
    expect(onTick.mock.calls).toEqual([[0]])
    expect(vi.getTimerCount()).toBe(0)
  })
})
