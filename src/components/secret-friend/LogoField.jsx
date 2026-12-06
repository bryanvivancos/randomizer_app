import { useRef, useState } from "react"
import Button from "../ui/Button"
import { LOGO_TYPES } from "../../../supabase/functions/_shared/rules.js"
import { compressLogo, LogoError } from "../../logic/secret-friend/logo"

// Compresses the chosen image right away; `onChange` receives { type, data } or null.
const LogoField = ({ value, error, onChange, onBusyChange }) => {
    const [localError, setLocalError] = useState("")
    const [busy, setBusy] = useState(false)
    const inputRef = useRef(null)
    // Only the latest selection may publish its result
    const selection = useRef(0)
    const message = localError || error

    const setProcessing = (next) => {
        setBusy(next)
        onBusyChange(next)
    }

    const handleFile = async (file) => {
        const current = ++selection.current
        setLocalError("")
        onChange(null)
        if (!file) return setProcessing(false)

        setProcessing(true)
        try {
            const logo = await compressLogo(file)
            if (current === selection.current) onChange(logo)
        } catch (failure) {
            if (current !== selection.current) return
            setLocalError(failure instanceof LogoError ? failure.message : "No se pudo procesar la imagen")
            inputRef.current.value = ""
        }
        if (current === selection.current) setProcessing(false)
    }

    const remove = () => {
        inputRef.current.value = ""
        handleFile(null)
        inputRef.current.focus()
    }

    return (
        <div data-slot="base" data-invalid={message ? "true" : undefined} className="flex flex-col gap-gutter-sm">
            <label htmlFor="exchange-logo" className="font-label text-label-lg text-on-surface-variant">Logo de la empresa o grupo (opcional)</label>
            <input
                ref={inputRef}
                id="exchange-logo"
                type="file"
                accept={LOGO_TYPES.join(",")}
                aria-invalid={message ? true : undefined}
                aria-describedby="exchange-logo-help"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="w-full min-w-0 font-body text-body-md text-on-surface-variant file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-surface-variant file:px-4 file:py-2 file:font-label file:text-label-sm file:text-on-surface-variant"
            />
            <p id="exchange-logo-help" aria-live="polite" className={`font-label text-label-sm ${message ? "text-error" : "text-on-surface-variant"}`}>
                {message || (busy ? "Preparando la imagen…" : "PNG, JPG o WebP de hasta 2 MB. La reducimos antes de subirla.")}
            </p>
            {value && (
                <div className="flex flex-wrap items-center gap-gutter-md">
                    <img src={`data:${value.type};base64,${value.data}`} alt="Vista previa del logo" className="size-16 rounded-md bg-surface-container-low object-contain p-1" />
                    <Button variant="ghost" size="sm" icon="delete" className="min-h-11" onClick={remove}>Quitar logo</Button>
                </div>
            )}
        </div>
    )
}

export default LogoField
