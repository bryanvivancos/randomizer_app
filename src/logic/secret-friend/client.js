import { createSecretFriendApi } from './api'

export const secretFriendApi = createSecretFriendApi({ baseUrl: import.meta.env.VITE_SUPABASE_URL })
