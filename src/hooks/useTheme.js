import { useCallback, useEffect, useRef, useState } from "react"

const STORAGE_KEY = "theme"
const DARK_QUERY = "(prefers-color-scheme: dark)"

const readStoredTheme = () => {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY)
        return stored === "light" || stored === "dark" ? stored : null
    } catch {
        return null
    }
}

// The initial attribute is set by the inline script in index.html (no flash).
const currentTheme = () => document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"

const applyTheme = (theme) => document.documentElement.setAttribute("data-theme", theme)

export function useTheme() {
    const [theme, setTheme] = useState(currentTheme)

    // Remembers an explicit choice even when storage is unavailable
    const hasChosen = useRef(false)

    // Follow OS changes only while the user has not chosen a theme explicitly.
    useEffect(() => {
        const media = window.matchMedia?.(DARK_QUERY)
        if (!media) return
        const onChange = () => {
            if (hasChosen.current || readStoredTheme()) return
            const next = media.matches ? "dark" : "light"
            applyTheme(next)
            setTheme(next)
        }
        media.addEventListener("change", onChange)
        return () => media.removeEventListener("change", onChange)
    }, [])

    const toggleTheme = useCallback(() => {
        const next = currentTheme() === "dark" ? "light" : "dark"
        hasChosen.current = true
        applyTheme(next)
        setTheme(next)
        try {
            window.localStorage.setItem(STORAGE_KEY, next)
        } catch {
            // storage unavailable (private mode): the theme still applies for this session
        }
    }, [])

    return { theme, toggleTheme }
}
