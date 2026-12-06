import { describe, expect, it } from 'vitest'
import { ADMIN_LINKS_KEY, readAdminLinks, saveAdminLink } from './adminLinks'

const memoryStorage = (initial = {}) => {
  const data = { ...initial }
  return { data, getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = String(value) } }
}

const entry = (adminToken) => ({ adminToken, name: `Intercambio ${adminToken}`, createdAt: '2026-12-01T10:00:00.000Z' })

describe('admin link storage', () => {
  it('uses the contract key', () => {
    expect(ADMIN_LINKS_KEY).toBe('secretFriendExchanges')
  })

  it('saves the newest exchange first and keeps only the contract fields', () => {
    const storage = memoryStorage()
    expect(saveAdminLink(entry('a'), storage)).toBe(true)
    expect(saveAdminLink({ ...entry('b'), password: 'secreto', assignedTo: 'Ana' }, storage)).toBe(true)
    expect(JSON.parse(storage.data[ADMIN_LINKS_KEY])).toEqual([entry('b'), entry('a')])
  })

  it('does not duplicate a token', () => {
    const storage = memoryStorage()
    saveAdminLink(entry('a'), storage)
    saveAdminLink(entry('a'), storage)
    expect(readAdminLinks(storage)).toEqual([entry('a')])
  })

  it.each(['not json', '{"a":1}', '[null, 3, {"name":"sin token"}]'])('ignores corrupted data: %s', (raw) => {
    expect(readAdminLinks(memoryStorage({ [ADMIN_LINKS_KEY]: raw }))).toEqual([])
  })

  it('survives an unavailable storage', () => {
    const broken = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('full') } }
    expect(readAdminLinks(broken)).toEqual([])
    expect(saveAdminLink(entry('a'), broken)).toBe(false)
    expect(readAdminLinks(null)).toEqual([])
    expect(saveAdminLink(entry('a'), null)).toBe(false)
  })
})
