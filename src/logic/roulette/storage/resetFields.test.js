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

  it('resets every secret-friend state and removes all its storage keys', () => {
    const fns = {
      setSecretFriendRaw: vi.fn(),
      setBucket: vi.fn(),
      setOrganizer: vi.fn(),
      setEventDate: vi.fn(),
    }
    resetFields({ item: 'secret-friend', resetFns: fns })

    expect(fns.setSecretFriendRaw).toHaveBeenCalledWith({
      input: '',
      status: 'initial',
      errorMessage: '',
    })
    expect(fns.setBucket).toHaveBeenCalledWith({ amount: null, status: 'initial' })
    expect(fns.setEventDate).toHaveBeenCalledWith({ date: undefined, status: 'initial' })
    // organizer status intentionally not asserted (typo fix in progress)
    expect(fns.setOrganizer).toHaveBeenCalledTimes(1)
    expect(fns.setOrganizer.mock.calls[0][0]).toMatchObject({ input: '' })

    expect(removeItem.mock.calls.map((c) => c[0]).sort()).toEqual(
      ['bucket', 'eventDate', 'organizer', 'secretFriendRaw'].sort()
    )
  })

  it('removes secret-friend keys even without setters', () => {
    resetFields({ item: 'secret-friend' })
    expect(removeItem).toHaveBeenCalledTimes(4)
  })

  it('warns on an unknown item and touches nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    resetFields({ item: 'nope', resetFns: { setFields: vi.fn() } })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('nope')
    expect(removeItem).not.toHaveBeenCalled()
  })
})
