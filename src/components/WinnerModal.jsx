import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import Button from "./ui/Button"
import Icon from "./ui/Icon"
import { useCountdown } from "../hooks/useCountdown"

// Counts down `seconds`, then reveals the already drawn winners in the same dialog.
const WinnerModal = ({ winners, seconds, onReveal, onClose }) => {
    const remaining = useCountdown(seconds)
    const revealed = remaining === 0
    const dialogRef = useRef(null)
    const closeRef = useRef(null)
    const listRef = useRef(null)

    const onCloseRef = useRef(onClose)

    const onRevealRef = useRef(onReveal)

    useEffect(() => {
        onCloseRef.current = onClose
        onRevealRef.current = onReveal
    })

    useEffect(() => {
        if (!revealed) return
        closeRef.current?.focus({ preventScroll: true })
        onRevealRef.current?.()
    }, [revealed])

    // Mount only: while open the app behind is inert and unscrollable; closing
    // restores focus to the element that opened the dialog.
    useEffect(() => {
        const opener = document.activeElement
        const appRoot = document.getElementById("root")
        const previousOverflow = document.body.style.overflow
        appRoot?.setAttribute("inert", "")
        document.body.style.overflow = "hidden"
        // The dialog itself takes focus, so a repeated Enter cannot cancel the countdown
        dialogRef.current?.focus({ preventScroll: true })

        const handleKeyDown = (e) => {
            if (e.key === "Escape") onCloseRef.current()
            // Keep Tab inside the dialog: it alternates between the winners list and "Close"
            if (e.key === "Tab") {
                e.preventDefault()
                const next = document.activeElement === closeRef.current && listRef.current ? listRef : closeRef
                next.current?.focus()
            }
        }
        window.addEventListener("keydown", handleKeyDown)

        return () => {
            window.removeEventListener("keydown", handleKeyDown)
            document.body.style.overflow = previousOverflow
            appRoot?.removeAttribute("inert")
            opener?.focus?.()
        }
    }, [])

    // Close only when the backdrop itself is clicked, and not during the countdown:
    // the second click of a double click on the draw button would land here
    const handleBackgroundClick = (e) => {
        if (revealed && e.target === e.currentTarget) onClose()
    }

    const title = !revealed ? "Sorteando" : winners.length === 1 ? "Ganador" : "Ganadores"

    // Portal to <body>: the page entrance animation uses `transform`, which would
    // otherwise become the containing block of this fixed overlay.
    return createPortal(
        <div
            className="fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] animate-fade-in place-items-center justify-items-center overflow-y-auto bg-scrim/60 p-gutter-md"
            onClick={handleBackgroundClick}
            // Pressing on the backdrop must not move focus out of the dialog
            onMouseDown={(e) => { if (e.target === e.currentTarget) e.preventDefault() }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="winner-modal-title"
                tabIndex={-1}
                className="flex w-full min-w-0 max-w-md animate-surface-enter outline-none flex-col items-center gap-gutter-md rounded-xl bg-surface-container-lowest p-6 text-on-surface shadow-card md:p-8"
            >
                <span className="inline-flex size-14 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                    <Icon name="trophy" className="text-display-lg-mobile" />
                </span>
                <h2 id="winner-modal-title" className="font-display text-title-lg text-on-surface">
                    {title}
                    {revealed && <span className="ml-2 font-mono text-label-lg text-on-surface-variant">({winners.length})</span>}
                </h2>

                {/* Announces the start and the result, not every tick */}
                <p className="sr-only" aria-live="polite">
                    {revealed ? `${title}: ${winners.join(", ")}` : `Cuenta regresiva de ${seconds} segundos`}
                </p>

                {revealed ? (
                    <ul ref={listRef} tabIndex={0} aria-label="Lista de ganadores" className="flex max-h-[45dvh] w-full animate-surface-enter flex-col gap-gutter-sm overflow-y-auto rounded-xl">
                        {winners.map((winner, i) => (
                            <li
                                key={i}
                                className="flex shrink-0 items-center gap-gutter-sm rounded-xl bg-surface-container-low px-4 py-3 font-title text-title-lg text-on-surface"
                            >
                                <Icon name="trophy" className="text-primary" />
                                <span className="min-w-0 wrap-anywhere">{winner}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div role="timer" aria-label="Segundos restantes" className="flex min-h-36 w-full items-center justify-center rounded-xl bg-surface-container-low px-4">
                        <span key={remaining} className="min-w-0 animate-countdown-tick wrap-anywhere text-center font-display text-countdown tabular-nums text-primary">
                            {remaining}
                        </span>
                    </div>
                )}

                <Button
                    ref={closeRef}
                    variant={revealed ? "primary" : "tonal"}
                    // The second click of a double click on the draw button can land on "Cancel"
                    onClick={(e) => { if (revealed || e.detail <= 1) onClose() }}
                    className="w-full"
                >
                    {revealed ? "Cerrar" : "Cancelar"}
                </Button>
            </div>
        </div>,
        document.body,
    )
}

export default WinnerModal
