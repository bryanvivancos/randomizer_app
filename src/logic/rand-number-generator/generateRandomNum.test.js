import { afterEach, describe, expect, it, vi } from 'vitest'
import { generateRandomNum } from './generateRandomNum'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('generateRandomNum', () => {
  it('returns a result within [min, max] inclusive over many draws', () => {
    const seen = new Set()
    for (let i = 0; i < 2000; i++) {
      const { result, showAlert } = generateRandomNum({ min: 1, max: 5 })
      expect(showAlert).toBe(false)
      expect(Number.isInteger(result)).toBe(true)
      expect(result).toBeGreaterThanOrEqual(1)
      expect(result).toBeLessThanOrEqual(5)
      seen.add(result)
    }
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5])
  })

  it('reaches both bounds with a mocked Math.random', () => {
    const spy = vi.spyOn(Math, 'random')
    spy.mockReturnValue(0)
    expect(generateRandomNum({ min: 3, max: 9 }).result).toBe(3)
    spy.mockReturnValue(0.999999)
    expect(generateRandomNum({ min: 3, max: 9 }).result).toBe(9)
  })

  it('returns that number when min === max', () => {
    expect(generateRandomNum({ min: 7, max: 7 })).toEqual({ result: 7, showAlert: false })
  })

  it('accepts numeric strings', () => {
    for (let i = 0; i < 200; i++) {
      const { result, showAlert } = generateRandomNum({ min: '2', max: '4' })
      expect(showAlert).toBe(false)
      expect(result).toBeGreaterThanOrEqual(2)
      expect(result).toBeLessThanOrEqual(4)
    }
    expect(generateRandomNum({ min: '5', max: '5' }).result).toBe(5)
  })

  it('rounds decimals: min up (ceil), max down (floor)', () => {
    for (let i = 0; i < 200; i++) {
      const { result } = generateRandomNum({ min: 1.2, max: 3.8 })
      expect(result).toBeGreaterThanOrEqual(2)
      expect(result).toBeLessThanOrEqual(3)
    }
  })

  it('returns an alert when max < min', () => {
    expect(generateRandomNum({ min: 10, max: 5 })).toEqual({ result: null, showAlert: true })
  })

  it('returns an alert when max <= 0', () => {
    expect(generateRandomNum({ min: -5, max: 0 })).toEqual({ result: null, showAlert: true })
    expect(generateRandomNum({ min: 0, max: 0 })).toEqual({ result: null, showAlert: true })
  })

  it('returns an alert for non-numeric input', () => {
    expect(generateRandomNum({ min: 1, max: '' })).toEqual({ result: null, showAlert: true })
    expect(generateRandomNum({ min: 1, max: 'abc' })).toEqual({ result: null, showAlert: true })
  })

  it('current behaviour: negative ranges are rejected only when max <= 0', () => {
    expect(generateRandomNum({ min: -10, max: -5 }).showAlert).toBe(true)
    const { result, showAlert } = generateRandomNum({ min: -3, max: 3 })
    expect(showAlert).toBe(false)
    expect(result).toBeGreaterThanOrEqual(-3)
    expect(result).toBeLessThanOrEqual(3)
  })

  it('current behaviour: a decimal range containing no integer yields a value outside it', () => {
    // parseInt check passes (1 >= 1) but ceil(1.2)=2 > floor(1.5)=1
    const { result, showAlert } = generateRandomNum({ min: 1.2, max: 1.5 })
    expect(showAlert).toBe(false)
    expect(result).toBe(2)
  })
})
