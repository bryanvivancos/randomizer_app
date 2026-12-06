import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'

// Accessible dialog: the app behind is inert, Tab stays inside, Escape calls
// `onClose` and closing restores focus to the element that opened it.
const Modal = ({ labelledBy, describedBy, onClose, children }) => {
    const dialogRef = useRef(null)
    const onCloseRef = useRef(onClose)

    useEffect(() => {
        onCloseRef.current = onClose
    })

    useEffect(() => {
        const opener = document.activeElement
        const appRoot = document.getElementById("root")
        const previousOverflow = document.body.style.overflow
        appRoot?.setAttribute("inert", "")
        document.body.style.overflow = "hidden"
        // The dialog itself takes focus, so a repeated Enter cannot confirm anything
        dialogRef.current.focus({ preventScroll: true })

        const handleKeyDown = (e) => {
            if (e.key === "Escape") onCloseRef.current()
            if (e.key !== "Tab") return
            e.preventDefault()
            const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
            if (items.length === 0) return dialogRef.current.focus()
            const current = items.indexOf(document.activeElement)
            const step = e.shiftKey ? -1 : 1
            const next = current === -1 ? (e.shiftKey ? items.length - 1 : 0) : (current + step + items.length) % items.length
            items[next].focus()
        }
        window.addEventListener("keydown", handleKeyDown)

        return () => {
            window.removeEventListener("keydown", handleKeyDown)
            document.body.style.overflow = previousOverflow
            appRoot?.removeAttribute("inert")
            opener?.focus?.()
        }
    }, [])

    // A focused button that becomes disabled would drop focus out of the dialog.
    // Declared after the mount effect, which must record the opener first.
    useEffect(() => {
        if (!dialogRef.current.contains(document.activeElement)) dialogRef.current.focus({ preventScroll: true })
    })

    // Portal to <body>: the page entrance animation uses `transform`
    return createPortal(
        <div
            className="fixed inset-0 z-50 flex animate-fade-in overflow-y-auto bg-scrim/60 p-gutter-md"
            // Pressing on the backdrop must not move focus out of the dialog
            onMouseDown={(e) => { if (e.target === e.currentTarget) e.preventDefault() }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                aria-describedby={describedBy}
                tabIndex={-1}
                className="m-auto flex w-full min-w-0 max-w-md animate-surface-enter flex-col gap-gutter-md rounded-xl bg-surface-container-lowest p-6 text-on-surface shadow-card outline-none md:p-8"
            >
                {children}
            </div>
        </div>,
        document.body,
    )
}

export default Modal
