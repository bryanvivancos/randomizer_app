// Secret Friend draw: Fisher-Yates with unbiased cryptographic randomness,
// repeated until the permutation is a derangement. Backend only.
import { LIMITS } from './rules.js'

const RANGE = 2 ** 32
const MAX_REJECTIONS = 1000
// About 37% of permutations are derangements, so 1000 misses never happen in practice.
const MAX_ATTEMPTS = 1000

const secureUint32 = () => crypto.getRandomValues(new Uint32Array(1))[0]

// Uniform integer in [0, max). Values from the incomplete tail of the 32 bit
// range are rejected, because taking them modulo `max` would bias the result.
export const randomInt = (max, nextUint32 = secureUint32) => {
    if (!Number.isInteger(max) || max < 1 || max > RANGE) throw new RangeError('Invalid upper bound')
    const limit = RANGE - (RANGE % max)
    for (let attempt = 0; attempt < MAX_REJECTIONS; attempt += 1) {
        const value = nextUint32()
        if (value < limit) return value % max
    }
    throw new Error('The random source keeps returning rejected values')
}

export const shuffle = (items, pick = randomInt) => {
    const result = [...items]
    for (let i = result.length - 1; i > 0; i -= 1) {
        const j = pick(i + 1)
        const swapped = result[i]
        result[i] = result[j]
        result[j] = swapped
    }
    return result
}

// Everyone gives exactly once, receives exactly once and never to themselves.
export const isValidDraw = (ids, assignments) => {
    const known = new Set(ids)
    if (known.size !== ids.length || assignments.length !== ids.length) return false
    const givers = new Set()
    const receivers = new Set()
    for (const { giverId, receiverId } of assignments) {
        if (giverId === receiverId || !known.has(giverId) || !known.has(receiverId)) return false
        givers.add(giverId)
        receivers.add(receiverId)
    }
    return givers.size === ids.length && receivers.size === ids.length
}

// Rejecting whole shuffles keeps every derangement equally likely.
export const drawAssignments = (ids, { randomInt: pick = randomInt, maxAttempts = MAX_ATTEMPTS } = {}) => {
    if (ids.length < LIMITS.participantsMin || new Set(ids).size !== ids.length) {
        throw new Error('The draw needs at least 3 unique participant ids')
    }
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const receivers = shuffle(ids, pick)
        const assignments = ids.map((giverId, index) => ({ giverId, receiverId: receivers[index] }))
        if (isValidDraw(ids, assignments)) return assignments
    }
    throw new Error('No valid draw found within the attempt limit')
}
