// Reads the function configuration through an injected getter (`Deno.env.get`).
import { createSupabaseStore } from './store.js'

export const parseOrigins = (value) => (value ?? '').split(',').map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean)

export const storeFromEnv = (get) => createSupabaseStore({
    url: get('SUPABASE_URL'),
    serviceKey: get('SUPABASE_SERVICE_ROLE_KEY'),
    // Only needed when the browser cannot reach SUPABASE_URL, as in the local stack.
    publicUrl: get('PUBLIC_SUPABASE_URL'),
})
