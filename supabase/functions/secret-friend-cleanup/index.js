import { createCleanupHandler } from '../_shared/cleanup.js'
import { storeFromEnv } from '../_shared/env.js'

const get = (name) => Deno.env.get(name)

Deno.serve(createCleanupHandler({ store: storeFromEnv(get), secret: get('CLEANUP_SECRET') }))
