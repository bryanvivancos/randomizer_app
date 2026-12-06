import { describe, expect, it } from 'vitest'
import { drawAssignments, isValidDraw, randomInt, shuffle } from './draw.js'

const ids = (n) => Array.from({ length: n }, (_, i) => `id-${i}`)
const sourceOf = (...values) => {
    let index = 0
    return () => {
        if (index >= values.length) throw new Error('source exhausted')
        return values[index++]
    }
}

describe('randomInt', () => {
    it('rejects values from the biased tail of the 32 bit range', () => {
        // 2^32 mod 3 = 1, so only 0xFFFFFFFF is biased.
        expect(randomInt(3, sourceOf(0xffffffff, 4))).toBe(1)
        expect(randomInt(3, sourceOf(0xfffffffe))).toBe(2)
        // 2^32 mod 100 = 96.
        expect(randomInt(100, sourceOf(4294967200, 4294967295, 199))).toBe(99)
        expect(randomInt(100, sourceOf(4294967199))).toBe(99)
    })

    it('gives up instead of looping forever on a broken source', () => {
        expect(() => randomInt(3, () => 0xffffffff)).toThrow()
    })

    it('rejects invalid bounds', () => {
        for (const max of [0, -1, 1.5, 2 ** 32 + 1]) expect(() => randomInt(max)).toThrow()
    })
})

describe('shuffle', () => {
    it('maps every Fisher-Yates choice sequence to a different permutation', () => {
        const seen = new Set()
        for (let a = 0; a < 4; a += 1) {
            for (let b = 0; b < 3; b += 1) {
                for (let c = 0; c < 2; c += 1) {
                    const choices = sourceOf(a, b, c)
                    seen.add(shuffle([0, 1, 2, 3], () => choices()).join(''))
                }
            }
        }
        expect(seen.size).toBe(24)
    })

    it('does not mutate its input', () => {
        const input = [1, 2, 3]
        shuffle(input)
        expect(input).toEqual([1, 2, 3])
    })
})

describe('isValidDraw', () => {
    const pair = (giverId, receiverId) => ({ giverId, receiverId })

    it('accepts a derangement', () => {
        expect(isValidDraw(['a', 'b', 'c'], [pair('a', 'b'), pair('b', 'c'), pair('c', 'a')])).toBe(true)
    })

    it('rejects self assignments, repeated or unknown ids and missing pairs', () => {
        const people = ['a', 'b', 'c']
        expect(isValidDraw(people, [pair('a', 'a'), pair('b', 'c'), pair('c', 'b')])).toBe(false)
        expect(isValidDraw(people, [pair('a', 'b'), pair('b', 'a'), pair('c', 'a')])).toBe(false)
        expect(isValidDraw(people, [pair('a', 'b'), pair('a', 'c'), pair('c', 'a')])).toBe(false)
        expect(isValidDraw(people, [pair('a', 'b'), pair('b', 'x'), pair('c', 'a')])).toBe(false)
        expect(isValidDraw(people, [pair('a', 'b'), pair('b', 'a')])).toBe(false)
    })
})

describe('drawAssignments', () => {
    it('gives every participant exactly one other participant for 3 to 100 people', () => {
        for (let n = 3; n <= 100; n += 1) {
            const people = ids(n)
            const pairs = drawAssignments(people)
            expect(pairs.map((p) => p.giverId)).toEqual(people)
            expect(new Set(pairs.map((p) => p.receiverId)).size).toBe(n)
            expect(pairs.every((p) => p.giverId !== p.receiverId && people.includes(p.receiverId))).toBe(true)
        }
    })

    it('reshuffles until the permutation is a derangement', () => {
        let calls = 0
        // The first two draws for 3 people produce the identity, which must be rejected.
        const identityThenCycle = (max) => {
            calls += 1
            return calls <= 2 ? max - 1 : 0
        }
        expect(isValidDraw(ids(3), drawAssignments(ids(3), { randomInt: identityThenCycle }))).toBe(true)
        expect(calls).toBe(4)
    })

    it('stops after a bounded number of attempts', () => {
        expect(() => drawAssignments(ids(3), { randomInt: (max) => max - 1, maxAttempts: 5 })).toThrow()
    })

    it('requires at least 3 unique ids', () => {
        expect(() => drawAssignments(ids(2))).toThrow()
        expect(() => drawAssignments(['a', 'a', 'b'])).toThrow()
    })

    // 9 derangements of 4 elements, 8 degrees of freedom. A fair draw exceeds a
    // chi-square of 50 with probability below 1e-7, so this does not flake.
    it('picks all derangements of 4 participants with the same probability', () => {
        const samples = 90_000
        const counts = new Map()
        for (let i = 0; i < samples; i += 1) {
            const key = drawAssignments(ids(4)).map((p) => p.receiverId).join()
            counts.set(key, (counts.get(key) ?? 0) + 1)
        }
        expect(counts.size).toBe(9)
        const expected = samples / 9
        const chiSquare = [...counts.values()].reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0)
        expect(chiSquare).toBeLessThan(50)
    }, 30_000)
})
