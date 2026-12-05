import { afterEach, describe, expect, it, vi } from 'vitest'
import { selectWinner } from './selectWinner'

const inputs = (...values) => values.map((value) => ({ value }))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('selectWinner', () => {
  it('picks winners from the input fields, ignoring empty ones', () => {
    const source = ['Ana', 'Beto', 'Carla']
    const res = selectWinner({
      noWinners: 2,
      inputsItem: inputs('Ana', '', 'Beto', '', 'Carla'),
      textArea: '',
    })
    expect(res.showModal).toBe(true)
    expect(res.winners).toHaveLength(2)
    expect(new Set(res.winners).size).toBe(2)
    res.winners.forEach((w) => expect(source).toContain(w))
  })

  it('picks winners from the textarea (one name per line, blank lines ignored)', () => {
    const source = ['Ana', 'Beto', 'Carla']
    const res = selectWinner({
      noWinners: 3,
      inputsItem: inputs(''),
      textArea: 'Ana\n\nBeto\r\nCarla\n',
    })
    expect(res.showModal).toBe(true)
    expect([...res.winners].sort()).toEqual(source)
  })

  it('accepts the winner count as a numeric string', () => {
    const res = selectWinner({
      noWinners: '1',
      inputsItem: inputs('Ana', 'Beto'),
      textArea: '',
    })
    expect(res.winners).toHaveLength(1)
  })

  it('alerts when there are more winners than participants (inputs)', () => {
    expect(
      selectWinner({ noWinners: 3, inputsItem: inputs('Ana', 'Beto'), textArea: '' })
    ).toEqual({ showAlert: true })
  })

  it('alerts when there are more winners than participants (textarea)', () => {
    expect(
      selectWinner({ noWinners: 3, inputsItem: inputs(''), textArea: 'Ana\nBeto' })
    ).toEqual({ showAlert: true })
  })

  it('alerts when both inputs and textarea are filled', () => {
    expect(
      selectWinner({ noWinners: 1, inputsItem: inputs('Ana'), textArea: 'Beto' })
    ).toEqual({ showAlert: true })
  })

  it('alerts when the winner count is not numeric', () => {
    expect(
      selectWinner({ noWinners: 'abc', inputsItem: inputs('Ana', 'Beto'), textArea: '' })
    ).toEqual({ showAlert: true })
  })

  it('alerts when there are no participants at all and count is positive', () => {
    expect(
      selectWinner({ noWinners: 1, inputsItem: inputs(''), textArea: '' })
    ).toEqual({ showAlert: true })
  })

  it('returns distinct winners from the source with the requested length', () => {
    const source = ['a', 'b', 'c', 'd', 'e', 'f']
    for (let n = 1; n <= source.length; n++) {
      const res = selectWinner({ noWinners: n, inputsItem: inputs(...source), textArea: '' })
      expect(res.winners).toHaveLength(n)
      expect(new Set(res.winners).size).toBe(n)
      res.winners.forEach((w) => expect(source).toContain(w))
    }
  })

  it('is deterministic with a mocked Math.random (Fisher-Yates, inputs)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const res = selectWinner({
      noWinners: 3,
      inputsItem: inputs('a', 'b', 'c'),
      textArea: '',
    })
    expect(res.winners).toEqual(['b', 'c', 'a'])
    expect(
      selectWinner({ noWinners: 2, inputsItem: inputs('a', 'b', 'c'), textArea: '' }).winners
    ).toEqual(['b', 'c'])
  })

  it('is deterministic with a mocked Math.random (Fisher-Yates, textarea)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const res = selectWinner({ noWinners: 3, inputsItem: inputs(''), textArea: 'a\nb\nc' })
    expect(res.winners).toEqual(['b', 'c', 'a'])
  })

  it('does not mutate the input field objects', () => {
    const items = inputs('a', 'b', 'c')
    selectWinner({ noWinners: 2, inputsItem: items, textArea: '' })
    expect(items.map((i) => i.value)).toEqual(['a', 'b', 'c'])
  })

  it('current behaviour: a count of 0 returns an empty winners list with showModal', () => {
    expect(
      selectWinner({ noWinners: 0, inputsItem: inputs('a'), textArea: '' })
    ).toEqual({ winners: [], showModal: true })
  })
})
