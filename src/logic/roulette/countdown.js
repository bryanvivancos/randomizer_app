// Pure countdown rules: input validation, stored preference and the timer itself.

export const COUNTDOWN_STORAGE_KEY = "countdownPreference"
export const QUICK_DURATIONS = ["3", "5"]
export const DEFAULT_PREFERENCE = { mode: "3", custom: "" }

// Returns the number for a positive whole number written in digits, otherwise null.
export const parsePositiveInteger = (value) => {
    const text = String(value).trim()
    if (!/^\d+$/.test(text)) return null
    const number = Number(text)
    return Number.isSafeInteger(number) && number > 0 ? number : null
}

export const parsePreference = (raw) => {
    try {
        const stored = JSON.parse(raw)
        const mode = [...QUICK_DURATIONS, "custom"].includes(stored?.mode) ? stored.mode : DEFAULT_PREFERENCE.mode
        const custom = typeof stored?.custom === "string" ? stored.custom : DEFAULT_PREFERENCE.custom
        return { mode, custom }
    } catch {
        return DEFAULT_PREFERENCE
    }
}

export const preferenceSeconds = ({ mode, custom }) => parsePositiveInteger(mode === "custom" ? custom : mode)

// Calls onTick with each new remaining second until 0. Remaining time is derived from a
// deadline, so throttled timers cannot stretch the countdown. Returns a cancel function.
export const startCountdown = (seconds, onTick) => {
    const deadline = Date.now() + seconds * 1000
    let remaining = seconds
    const timer = setInterval(() => {
        const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
        if (next === remaining) return
        remaining = next
        if (next === 0) clearInterval(timer)
        onTick(next)
    }, 100)
    return () => clearInterval(timer)
}
