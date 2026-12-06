import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetFields } from './resetFields'

let removeItem

beforeEach(() => {
  removeItem = vi.fn()
  vi.stubGlobal('window', { localStorage: { removeItem } })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('resetFields', () => {
  it('resets the roulette inputs and removes their storage key', () => {
    const setFields = vi.fn()
    resetFields({ item: 'input', resetFns: { setFields } })
    expect(setFields).toHaveBeenCalledWith([{ value: '' }])
    expect(removeItem).toHaveBeenCalledTimes(1)
    expect(removeItem).toHaveBeenCalledWith('inputFields')
  })

  it('does nothing for input when no setter is provided', () => {
    resetFields({ item: 'input' })
    expect(removeItem).not.toHaveBeenCalled()
  })

  it('resets the roulette textarea and removes its storage key', () => {
    const setText = vi.fn()
    resetFields({ item: 'textarea', resetFns: { setText } })
    expect(setText).toHaveBeenCalledWith('')
    expect(removeItem).toHaveBeenCalledTimes(1)
    expect(removeItem).toHaveBeenCalledWith('textValue')
  })

  it('does nothing for textarea when no setter is provided', () => {
    resetFields({ item: 'textarea', resetFns: {} })
    expect(removeItem).not.toHaveBeenCalled()
  })

  it('warns on an unknown item and touches nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    resetFields({ item: 'nope', resetFns: { setFields: vi.fn() } })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('nope')
    expect(removeItem).not.toHaveBeenCalled()
  })
})
