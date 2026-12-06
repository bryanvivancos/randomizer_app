import { describe, expect, it, vi } from 'vitest'
import { compressLogo, fitWithin } from './logo'

const KB = 1024
const file = { type: 'image/jpeg', size: 1500 * KB }
const fakeBlob = (type, size) => ({ type, size, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer })
const decode = async () => ({ width: 2000, height: 1000 })

describe('fitWithin', () => {
  it('downscales keeping the ratio and never upscales', () => {
    expect(fitWithin(2000, 1000, 512)).toEqual({ width: 512, height: 256 })
    expect(fitWithin(100, 50, 512)).toEqual({ width: 100, height: 50 })
    expect(fitWithin(4000, 1, 512)).toEqual({ width: 512, height: 1 })
  })
})

describe('compressLogo', () => {
  it('re-encodes at most 512 px and returns base64 without a data prefix', async () => {
    const encode = vi.fn(async () => fakeBlob('image/webp', 40 * KB))
    await expect(compressLogo(file, { decode, encode })).resolves.toEqual({ type: 'image/webp', data: 'AQID' })
    expect(encode.mock.calls[0][1]).toEqual({ width: 512, height: 256 })
  })

  it('keeps shrinking until the result fits in 512 KB', async () => {
    const encode = vi.fn(async (_image, { width }) => fakeBlob('image/png', width > 300 ? 900 * KB : 100 * KB))
    await expect(compressLogo(file, { decode, encode })).resolves.toMatchObject({ type: 'image/png' })
    expect(encode.mock.calls.at(-1)[1].width).toBeLessThanOrEqual(300)
  })

  it('fails when nothing fits', async () => {
    const encode = async () => fakeBlob('image/png', 900 * KB)
    await expect(compressLogo(file, { decode, encode })).rejects.toThrow(/comprimir/)
  })

  it.each([
    [{ type: 'image/gif', size: 10 }, /PNG, JPG o WebP/],
    [{ type: 'image/png', size: 2 * 1024 * KB + 1 }, /2048 KB/],
  ])('rejects %o before decoding', async (input, message) => {
    const spy = vi.fn()
    await expect(compressLogo(input, { decode: spy, encode: spy })).rejects.toThrow(message)
    expect(spy).not.toHaveBeenCalled()
  })

  it('reports unreadable images', async () => {
    const broken = async () => { throw new Error('bad') }
    await expect(compressLogo(file, { decode: broken, encode: broken })).rejects.toThrow(/leer la imagen/)
  })
})
