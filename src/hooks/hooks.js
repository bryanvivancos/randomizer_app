import { useEffect } from "react"

// Persists a value under `key`. Raw value is stored (no JSON.stringify); callers serialize if needed.
export function useSaveToStorage({ key, value }) {
    useEffect(() => {
        try {
            window.localStorage.setItem(key, value)
        } catch (e) {
            console.warn(`useSaveToStorage: could not save "${key}"`, e)
        }
    }, [key, value])
}
