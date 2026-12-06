import { parseParticipantList, validateExchange } from '../../../supabase/functions/_shared/rules.js'

// Only plain amounts with up to 2 decimals: "1,000" is ambiguous and rejected.
export const parseBudget = (raw) => {
    const text = String(raw ?? '').trim()
    return /^\d+([.,]\d{1,2})?$/.test(text) ? Number(text.replace(',', '.')) : NaN
}

const pad = (number) => String(number).padStart(2, '0')

export const todayIso = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

// `form.participants` is the raw textarea text. `exchange` follows the API
// contract; `participants` is the final list, organizer included when chosen.
export const buildExchange = (form, { today }) => {
    const listed = parseParticipantList(form.participants)
    const { value, errors } = validateExchange(
        { ...form, budget: parseBudget(form.budget), participants: listed },
        { today },
    )
    return { exchange: { ...value, participants: listed }, errors, participants: value.participants }
}

const randomValues = (bytes) => crypto.getRandomValues(bytes)

export const createRequestKey = (fill = randomValues) => {
    const bytes = fill(new Uint8Array(32))
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// Retrying an identical payload must reuse its key so the draw is never duplicated.
// Kept in memory only: the fingerprint contains the password.
export const createRequestKeeper = () => {
    let last = null
    return {
        requestFor(exchange, logo) {
            const fingerprint = JSON.stringify([exchange, logo])
            if (last?.fingerprint !== fingerprint) last = { fingerprint, requestKey: createRequestKey() }
            return { requestKey: last.requestKey, acceptedTerms: true, exchange, logo }
        },
        reset() {
            last = null
        },
    }
}
