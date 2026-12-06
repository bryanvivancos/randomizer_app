import { describe, expect, it } from 'vitest'
import { GAMES, isGameAvailable } from './games'

describe('game availability', () => {
  it('keeps Secret Friend featured but unavailable', () => {
    expect(GAMES.find((game) => game.id === 'secret-friend')?.featured).toBe(true)
    expect(isGameAvailable('secret-friend')).toBe(false)
  })

  it('keeps the other games available', () => {
    expect(isGameAvailable('roulette')).toBe(true)
    expect(isGameAvailable('rand-num-generator')).toBe(true)
  })

  it('treats unknown games as unavailable', () => {
    expect(isGameAvailable('unknown')).toBe(false)
  })
})
