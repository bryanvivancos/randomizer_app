import { afterEach, describe, expect, it, vi } from 'vitest'

const loadGames = async (flag) => {
  vi.stubEnv('VITE_SECRET_FRIEND_ENABLED', flag)
  vi.resetModules()
  return import('./games')
}

const secretFriend = (games) => games.find((game) => game.id === 'secret-friend')

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('game availability', () => {
  it.each(['', 'false', 'TRUE', '1'])('keeps Secret Friend featured but unavailable when the flag is %j', async (flag) => {
    const { GAMES, isGameAvailable } = await loadGames(flag)
    expect(secretFriend(GAMES).featured).toBe(true)
    expect(isGameAvailable('secret-friend')).toBe(false)
    expect(secretFriend(GAMES).description).toMatch(/^Pronto/)
  })

  it("enables Secret Friend only when the flag is 'true'", async () => {
    const { GAMES, isGameAvailable } = await loadGames('true')
    expect(isGameAvailable('secret-friend')).toBe(true)
    expect(secretFriend(GAMES).description).not.toMatch(/Pronto/)
  })

  it('keeps the other games available', async () => {
    const { isGameAvailable } = await loadGames('')
    expect(isGameAvailable('roulette')).toBe(true)
    expect(isGameAvailable('rand-num-generator')).toBe(true)
  })

  it('treats unknown games as unavailable', async () => {
    const { isGameAvailable } = await loadGames('true')
    expect(isGameAvailable('unknown')).toBe(false)
  })
})
