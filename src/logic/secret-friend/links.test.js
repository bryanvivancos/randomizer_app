import { describe, expect, it, vi } from 'vitest'
import { adminPath, adminUrl, copyText, revealUrl, whatsAppUrl } from './links'

describe('secret friend links', () => {
  it('builds the individual and admin links on the hash router', () => {
    expect(revealUrl('https://app.test', 'abc_-1')).toBe('https://app.test/#/secret-friend/reveal/abc_-1')
    expect(adminUrl('https://app.test', 'xyz')).toBe('https://app.test/#/secret-friend/admin/xyz')
    expect(adminPath('xyz')).toBe('/secret-friend/admin/xyz')
  })

  it('prefills a Spanish WhatsApp message with the individual link', () => {
    const url = whatsAppUrl({ label: 'Ana (1)', exchangeName: 'Navidad & Co', link: 'https://app.test/#/secret-friend/reveal/t' })
    expect(url.startsWith('https://wa.me/?text=')).toBe(true)
    const text = new URL(url).searchParams.get('text')
    expect(text).toContain('Hola, Ana (1)')
    expect(text).toContain('«Navidad & Co»')
    expect(text).toContain('https://app.test/#/secret-friend/reveal/t')
    expect(text).toContain('contraseña')
  })

  it('copies through the clipboard and reports failures', async () => {
    const writeText = vi.fn(async () => {})
    await expect(copyText('x', { writeText })).resolves.toBe(true)
    expect(writeText).toHaveBeenCalledWith('x')
    await expect(copyText('x', { writeText: async () => { throw new Error('denied') } })).resolves.toBe(false)
    await expect(copyText('x', null)).resolves.toBe(false)
  })
})
