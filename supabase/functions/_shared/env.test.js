import { describe, expect, it } from 'vitest'
import { parseOrigins } from './env.js'

describe('parseOrigins', () => {
    it('reads a comma separated list and ignores blanks and trailing slashes', () => {
        expect(parseOrigins(' http://localhost:5173 ,https://example.test/,')).toEqual(['http://localhost:5173', 'https://example.test'])
        expect(parseOrigins(undefined)).toEqual([])
    })
})
