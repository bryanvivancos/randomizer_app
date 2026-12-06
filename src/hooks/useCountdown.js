import { useEffect, useState } from "react"
import { startCountdown } from "../logic/roulette/countdown"

// Remaining seconds of a countdown that starts on mount; the timer is cleared on unmount.
export function useCountdown(seconds) {
    const [remaining, setRemaining] = useState(seconds)

    useEffect(() => startCountdown(seconds, setRemaining), [seconds])

    return remaining
}
