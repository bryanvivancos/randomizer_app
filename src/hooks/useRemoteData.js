import { useCallback, useEffect, useState } from "react"
import { isDeadLink } from "../logic/secret-friend/errorCopy"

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

    const reload = useCallback(() => {
        setState((prev) => ({ ...prev, error: null, loading: true }))
        setAttempt((count) => count + 1)
    }, [])

    return { ...state, reload }
}
