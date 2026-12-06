// Deletes expired exchanges and their logos. Invoked by Supabase Cron.
import { timingSafeEqualText } from './crypto.js'
import { ApiError, ConfigError, describeError, logToConsole } from './errors.js'
import { errorResponse, jsonResponse } from './http.js'

const BATCH_SIZE = 100
const MAX_BATCHES = 20
const MIN_SECRET_LENGTH = 16

export const createCleanupHandler = ({ store, secret, log = logToConsole }) => {
    // Storage goes first: if it fails the rows survive and the next run retries.
    const deleteExpired = async () => {
        let deleted = 0
        for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
            const expired = await store.listExpired(BATCH_SIZE)
            if (!expired.length) break
            await store.removeLogos(expired.map((row) => row.logoPath).filter(Boolean))
            const removed = await store.deleteExpired(expired.map((row) => row.id))
            deleted += removed
            if (!removed) break
        }
        return deleted
    }

    // Logos left behind by creations that failed half way.
    const deleteOrphanLogos = async () => {
        const paths = await store.listOrphanLogos(BATCH_SIZE)
        await store.removeLogos(paths)
        return paths.length
    }

    return async (request) => {
        try {
            if (!secret || secret.length < MIN_SECRET_LENGTH) throw new ConfigError('CLEANUP_SECRET is missing or too short')
            if (request.method !== 'POST' || !timingSafeEqualText(request.headers.get('x-cleanup-secret') ?? '', secret)) {
                throw new ApiError('unauthorized')
            }
            const deleted = await deleteExpired()
            const orphanLogos = await deleteOrphanLogos()
            await store.purgeRateLimits()
            return jsonResponse(200, { deleted, orphanLogos })
        } catch (error) {
            if (error instanceof ApiError) return errorResponse(error)
            log({ fn: 'secret-friend-cleanup', ...describeError(error) })
            return errorResponse({ code: 'server_error' })
        }
    }
}
