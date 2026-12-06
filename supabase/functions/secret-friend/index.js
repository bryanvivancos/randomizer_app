import { parseOrigins, storeFromEnv } from '../_shared/env.js'
import { createSecretFriendHandler } from '../_shared/handler.js'

const get = (name) => Deno.env.get(name)

Deno.serve(createSecretFriendHandler({
    store: storeFromEnv(get),
    linkKey: get('LINK_ENCRYPTION_KEY'),
    allowedOrigins: parseOrigins(get('ALLOWED_ORIGINS')),
}))
