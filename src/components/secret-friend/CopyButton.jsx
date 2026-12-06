import { useEffect, useRef, useState } from "react"
import Button from "../ui/Button"
import { copyText } from "../../logic/secret-friend/links"

const FEEDBACK_MS = 2500

// Copies `text`; when the clipboard is unavailable it shows the text to copy by hand.
const CopyButton = ({ text, label, ariaLabel, variant = "secondary", size = "sm", className = "" }) => {
    const [status, setStatus] = useState("idle")
    const timer = useRef(null)

    useEffect(() => () => clearTimeout(timer.current), [])

    const handleCopy = async () => {
        clearTimeout(timer.current)
        const copied = await copyText(text)
        setStatus(copied ? "copied" : "failed")
        if (copied) timer.current = setTimeout(() => setStatus("idle"), FEEDBACK_MS)
    }

    return (
        <>
            <Button
                variant={variant}
                size={size}
                icon={status === "copied" ? "check" : "content_copy"}
                aria-label={status === "copied" ? undefined : ariaLabel}
                className={`min-h-11 ${className}`}
                onClick={handleCopy}
            >
                {status === "copied" ? "Copiado" : label}
            </Button>
            <span className="sr-only" aria-live="polite">{status === "copied" ? "Enlace copiado" : ""}</span>
            {status === "failed" && (
                <label className="order-last flex w-full basis-full flex-col gap-gutter-xs font-label text-label-sm">
                    <span role="alert">No se pudo copiar. Selecciona el enlace y cópialo manualmente.</span>
                    <input
                        readOnly
                        autoFocus
                        value={text}
                        onFocus={(e) => e.target.select()}
                        className="w-full min-w-0 rounded-sm border border-outline bg-surface-container-low px-3 py-2 font-mono text-mono-md text-on-surface"
                    />
                </label>
            )}
        </>
    )
}

export default CopyButton
