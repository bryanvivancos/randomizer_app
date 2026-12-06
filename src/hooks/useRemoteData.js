import { useCallback, useEffect, useState } from "react"
import { isDeadLink } from "../logic/secret-friend/errorCopy"

const LOGO_RENEWAL_MARGIN_MS = 60_000
const LOGO_RENEWAL_MIN_MS = 30_000

// Loads on mount and on `reload`. A failed reload keeps the data already shown,
// unless the link stopped being valid. `load` must be stable.
export function useRemoteData(load) {
    const [state, setState] = useState({ data: null, error: null, loading: true })
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        let active = true
        load().then(
            (data) => { if (active) setState({ data, error: null, loading: false }) },
            (error) => {
                if (active) setState((prev) => ({ data: isDeadLink(error) ? null : prev.data, error, loading: false }))
            },
        )
        return () => { active = false }
    }, [load, attempt])

    // Signed logo URLs expire, so the page is reloaded quietly shortly before that.
    // The delay has a floor so a wrong device clock cannot cause a tight loop.
    const logoExpiresAt = state.data?.exchange?.logoUrlExpiresAt
    useEffect(() => {
        if (!logoExpiresAt) return undefined
        const delay = Math.max(Date.parse(logoExpiresAt) - Date.now() - LOGO_RENEWAL_MARGIN_MS, LOGO_RENEWAL_MIN_MS)
        const timer = setTimeout(() => setAttempt((count) => count + 1), delay)
        return () => clearTimeout(timer)
    }, [logoExpiresAt])

    const reload = useCallback(() => {
        setState((prev) => ({ ...prev, error: null, loading: true }))
        setAttempt((count) => count + 1)
    }, [])

    return { ...state, reload }
}
