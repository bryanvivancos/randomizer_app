import { useEffect, useRef, useState } from "react"
import confetti from "canvas-confetti"
import { Input, Textarea } from "@heroui/input"
import WinnerModal from "../components/WinnerModal"
import CountdownSettings from "../components/CountdownSettings"
import GamePage from "../components/ui/GamePage"
import Card from "../components/ui/Card"
import Button from "../components/ui/Button"
import Icon from "../components/ui/Icon"
import { inputClassNames, textareaClassNames } from "../components/ui/fieldStyles"
import { resetFields } from "../logic/roulette/storage/resetFields"
import { useSaveToStorage } from "../hooks/hooks"
import { selectWinner } from "../logic/roulette/selectWinner"
import {
    COUNTDOWN_STORAGE_KEY,
    parsePositiveInteger,
    parsePreference,
    preferenceSeconds,
} from "../logic/roulette/countdown"

const ALERT_MS = 5000

function Roulette() {
    // Participants typed one by one (persisted in localStorage)
    const [inputFields, setInputFields] = useState(() => {
        const fromStorage = window.localStorage.getItem("inputFields")
        if (fromStorage) {
            const parsed = JSON.parse(fromStorage)
            if (Array.isArray(parsed) && parsed.length > 0) return parsed
        }
        return [{ value: "" }]
    })

    // Participants typed in the textarea, one per line (persisted in localStorage)
    const [textValue, setTextValue] = useState(() => window.localStorage.getItem("textValue") || "")
    const [noWinners, setInputWinners] = useState("")
    // Countdown before the reveal (persisted in localStorage)
    const [countdown, setCountdown] = useState(() => {
        try {
            return parsePreference(window.localStorage.getItem(COUNTDOWN_STORAGE_KEY))
        } catch {
            return parsePreference(null)
        }
    })
    const [durationError, setDurationError] = useState(false)
    // The finished draw being presented: { winners, seconds }, or null when the modal is closed
    const [draw, setDraw] = useState(null)
    const drawOpen = useRef(false)
    const durationRef = useRef(null)
    const [showAlert, setShowAlert] = useState(false)
    const alertTimer = useRef(null)

    // Clear the pending alert timer on unmount
    useEffect(() => () => clearTimeout(alertTimer.current), [])

    const handleValueChange = (index, value) => {
        setInputFields((fields) => fields.map((field, i) => (i === index ? { ...field, value } : field)))
    }

    const handleAddFields = () => {
        setInputFields((fields) => [...fields, { value: "" }])
    }

    const handleRemoveFields = (index) => {
        setInputFields((fields) => fields.filter((_, i) => i !== index))
    }

    const showWinnersAlert = (visible) => {
        clearTimeout(alertTimer.current)
        setShowAlert(visible)
        if (visible) {
            alertTimer.current = setTimeout(() => setShowAlert(false), ALERT_MS)
        }
    }

    const handleWinner = (count) => {
        // The ref blocks a second draw even before the modal has rendered
        if (drawOpen.current) return

        const seconds = preferenceSeconds(countdown)
        setDurationError(seconds === null)
        if (seconds === null) {
            durationRef.current?.focus()
            return
        }

        // selectWinner would accept 0 or negative counts, so the count is checked first
        const result = parsePositiveInteger(count) === null
            ? { showAlert: true }
            : selectWinner({ noWinners: count, inputsItem: inputFields, textArea: textValue })

        showWinnersAlert(Boolean(result.showAlert))
        if (result.showModal) {
            drawOpen.current = true
            setDraw({ winners: result.winners, seconds })
        }
    }

    const handleCountdownChange = (preference) => {
        setCountdown(preference)
        setDurationError(false)
    }

    const handleCloseModal = () => {
        drawOpen.current = false
        setDraw(null)
    }

    // Skipped for reduced motion
    const celebrate = () => {
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
        confetti({ particleCount: 60, spread: 100, origin: { y: 0.8 } })
    }

    useSaveToStorage({
        key: "inputFields",
        value: JSON.stringify(inputFields),
    })

    useSaveToStorage({
        key: "textValue",
        value: textValue,
    })

    useSaveToStorage({
        key: COUNTDOWN_STORAGE_KEY,
        value: JSON.stringify(countdown),
    })

    return (
        <GamePage
            title="Sorteo de grupo"
            description="Ingresa los participantes, indica cuántos ganadores quieres y deja que el azar decida."
        >
            <Card as="section" aria-labelledby="participants-title" className="flex flex-col gap-gutter-md">
                <h2 id="participants-title" className="font-title text-title-lg text-on-surface">Participantes uno por uno</h2>

                <div className="flex flex-col gap-gutter-sm">
                    {inputFields.map((inputField, index) => (
                        <div className="flex items-center gap-gutter-sm" key={index}>
                            <Input
                                isRequired
                                aria-label={`Participante ${index + 1}`}
                                placeholder="Ingresa un participante"
                                value={inputField.value}
                                onValueChange={(value) => handleValueChange(index, value)}
                                onKeyDown={(e) => {
                                    // Enter adds a new field when the current one is not empty
                                    if (e.key === "Enter") {
                                        e.preventDefault()
                                        if (inputField.value.trim() !== "") handleAddFields()
                                    }
                                }}
                                variant="flat"
                                classNames={inputClassNames}
                            />
                            <Button
                                variant="danger"
                                size="icon"
                                icon="delete"
                                aria-label={`Eliminar participante ${index + 1}`}
                                onClick={() => handleRemoveFields(index)}
                            />
                        </div>
                    ))}
                </div>

                <div className="flex flex-wrap gap-gutter-sm">
                    <Button variant="secondary" size="sm" icon="add" onClick={handleAddFields}>
                        Añadir participante
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        icon="restart_alt"
                        onClick={() => resetFields({ item: "input", resetFns: { setFields: setInputFields } })}
                    >
                        Reiniciar
                    </Button>
                </div>
            </Card>

            <Card as="section" aria-labelledby="textarea-title" className="flex flex-col gap-gutter-md">
                <h2 id="textarea-title" className="font-title text-title-lg text-on-surface">O pega a todos los participantes</h2>

                <Textarea
                    aria-label="Lista de participantes"
                    placeholder="Ingresa a todos los participantes"
                    description="Escribe un nombre por línea para que el sorteo funcione correctamente."
                    value={textValue}
                    onValueChange={setTextValue}
                    variant="flat"
                    classNames={textareaClassNames}
                />

                <div>
                    <Button
                        variant="ghost"
                        size="sm"
                        icon="restart_alt"
                        onClick={() => resetFields({ item: "textarea", resetFns: { setText: setTextValue } })}
                    >
                        Reiniciar
                    </Button>
                </div>
            </Card>

            <Card as="section" aria-labelledby="winners-title" variant="elevated" className="flex flex-col gap-gutter-md">
                <h2 id="winners-title" className="font-title text-title-lg text-on-surface">Cantidad de ganadores</h2>

                <Input
                    isRequired
                    aria-label="Cantidad de ganadores"
                    placeholder="Cantidad de ganadores"
                    inputMode="numeric"
                    value={noWinners}
                    onValueChange={setInputWinners}
                    onKeyDown={(e) => {
                        // Enter triggers the draw
                        if (e.key === "Enter") {
                            e.preventDefault()
                            if (!e.repeat && noWinners.trim() !== "") handleWinner(noWinners)
                        }
                    }}
                    variant="flat"
                    classNames={{ ...inputClassNames, input: `${inputClassNames.input} font-mono` }}
                />

                <CountdownSettings
                    preference={countdown}
                    onChange={handleCountdownChange}
                    isInvalid={durationError}
                    inputRef={durationRef}
                    onSubmit={() => handleWinner(noWinners)}
                />

                {showAlert && (
                    <div
                        role="alert"
                        className="flex animate-fade-in items-start gap-gutter-sm rounded-xl bg-error-container p-4 text-on-error-container"
                    >
                        <Icon name="error" className="text-title-lg" />
                        <p className="font-body text-body-md">
                            La cantidad de ganadores a escoger debe ser un número, menor a la cantidad de participantes y solo 1 campo de ingreso debe estar activado.
                        </p>
                    </div>
                )}

                <Button
                    icon="casino"
                    className="w-full"
                    // A double click or a held Enter must not start another draw
                    onClick={(e) => { if (e.detail <= 1) handleWinner(noWinners) }}
                    onKeyDown={(e) => { if (e.repeat) e.preventDefault() }}
                >
                    Sortear ganadores
                </Button>
            </Card>

            {draw && (
                <WinnerModal
                    winners={draw.winners}
                    seconds={draw.seconds}
                    onReveal={celebrate}
                    onClose={handleCloseModal}
                />
            )}
        </GamePage>
    )
}

export default Roulette
