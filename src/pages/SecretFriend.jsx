import { useState } from "react"
import { Navigate, useNavigate } from "react-router-dom"
import { Input, Textarea } from "@heroui/input"
import { NumberInput } from "@heroui/number-input"
import { DateInput } from "@heroui/date-input"
import { CalendarDate } from "@internationalized/date"
import GamePage from "../components/ui/GamePage"
import Card from "../components/ui/Card"
import Button from "../components/ui/Button"
import Icon from "../components/ui/Icon"
import { inputClassNames, textareaClassNames, dateInputClassNames } from "../components/ui/fieldStyles"
import { resetFields } from "../logic/roulette/storage/resetFields"
import { asignSecretFriend, validateInputs } from "../logic/secret-friend/secret-friend"
import { useSaveToStorage, useValidateSecretFriend } from "../hooks/hooks"

export const ProtectedRoute = ({ children }) => {
    const { isValidate } = useValidateSecretFriend()

    if (!isValidate) {
        return <Navigate to="/secret-friend" replace />
    }
    return children
}

const readStorage = (key) => {
    try {
        return window.localStorage.getItem(key)
    } catch {
        return null
    }
}

const readBucket = () => {
    const amount = Number(readStorage("bucket"))
    return Number.isFinite(amount) && amount > 0 ? amount : null
}

const readEventDate = () => {
    const dateSaved = readStorage("eventDate")
    if (dateSaved) {
        try {
            const { year, month, day } = JSON.parse(dateSaved)
            if (year && month && day) return new CalendarDate(year, month, day)
        } catch (e) {
            console.warn("Error parsing event date from storage", e)
        }
    }
    return null
}

const numberInputClassNames = {
    ...inputClassNames,
    input: `${inputClassNames.input} font-mono`,
    stepperButton: "flex !h-6 !w-8 items-center justify-center text-on-surface-variant",
}

// NumberInput only commits on blur, so plain integer drafts are saved while typing
// (a reload before leaving the field must not lose the budget).
const saveBudgetDraft = (event) => {
    const draft = event.target.value
    if (!/^\d*$/.test(draft)) return
    try {
        window.localStorage.setItem("bucket", draft)
    } catch {
        // storage unavailable: the value is still kept in component state
    }
}

const focusFirstInvalidField = () => {
    requestAnimationFrame(() => {
        document
            .querySelector('main [data-slot="base"][data-invalid="true"] :is(textarea, input:not([type="hidden"]), [role="spinbutton"])')
            ?.focus()
    })
}

export const SecretFriend = () => {
    const { setIsValidate } = useValidateSecretFriend()
    const navigate = useNavigate()

    const [secretFriendRaw, setSecretFriendRaw] = useState(() => ({
        input: readStorage("secretFriendRaw") ?? "",
        status: "initial",
        errorMessage: "",
    }))
    const [bucket, setBucket] = useState(() => ({
        amount: readBucket(),
        status: "initial",
        errorMessage: "",
    }))
    const [organizer, setOrganizer] = useState(() => ({
        input: readStorage("organizer") ?? "",
        status: "initial",
        errorMessage: "",
    }))
    const [eventDate, setEventDate] = useState(() => ({
        date: readEventDate(),
        status: "initial",
        errorMessage: "",
    }))

    useSaveToStorage({ key: "secretFriendRaw", value: secretFriendRaw.input })
    // Never persist "null"/"NaN": an empty budget is stored as an empty string
    useSaveToStorage({ key: "bucket", value: Number.isFinite(bucket.amount) ? bucket.amount : "" })
    useSaveToStorage({ key: "organizer", value: organizer.input })
    useSaveToStorage({
        key: "eventDate",
        value: eventDate.date
            ? JSON.stringify({ year: eventDate.date.year, month: eventDate.date.month, day: eventDate.date.day })
            : "",
    })

    const handleClick = () => {
        const participants = secretFriendRaw.input
        const { hasError, errorMessages } = validateInputs({ participants, bucket, organizer, eventDate })

        const applyError = (setter, message) =>
            setter(prev => ({ ...prev, status: message ? "error" : "initial", errorMessage: message ?? "" }))

        applyError(setSecretFriendRaw, errorMessages.secretFriend)
        applyError(setBucket, errorMessages.bucket)
        applyError(setOrganizer, errorMessages.organizer)
        applyError(setEventDate, errorMessages.eventDate)

        setIsValidate(!hasError) // route protection
        if (hasError) {
            focusFirstInvalidField()
            return
        }

        const { asigns } = asignSecretFriend({ participants })
        navigate("/secret-friend-sent-confirmation", {
            state: { asigns, bucket, organizer, eventDate },
        })
    }

    const handleReset = () =>
        resetFields({
            item: "secret-friend",
            resetFns: { setSecretFriendRaw, setBucket, setOrganizer, setEventDate },
        })

    return (
        <GamePage
            title="Amigo secreto"
            description="Escribe a los participantes y completa los datos del evento. Sortearemos quién regala a quién. El envío de resultados a cada participante estará disponible próximamente."
        >
            <Card className="flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-on-surface">Participantes</h2>
                <Textarea
                    label="Participantes"
                    labelPlacement="outside"
                    placeholder="Ana&#10;Luis&#10;María"
                    description="Escribe un nombre por línea. Mínimo 3 participantes."
                    value={secretFriendRaw.input}
                    onValueChange={value => setSecretFriendRaw(prev => ({ ...prev, input: value, status: "initial", errorMessage: "" }))}
                    isInvalid={secretFriendRaw.status === "error"}
                    errorMessage={secretFriendRaw.errorMessage}
                    variant="bordered"
                    classNames={textareaClassNames}
                />
            </Card>

            <Card className="flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-on-surface">Detalles del evento</h2>
                <NumberInput
                    isRequired
                    label="Presupuesto"
                    labelPlacement="outside"
                    placeholder="0.00"
                    minValue={0}
                    value={bucket.amount ?? NaN}
                    onInput={saveBudgetDraft}
                    onValueChange={value => setBucket(prev => ({
                        ...prev,
                        amount: Number.isNaN(value) ? null : value,
                        status: "initial",
                        errorMessage: "",
                    }))}
                    isInvalid={bucket.status === "error"}
                    errorMessage={bucket.errorMessage}
                    variant="bordered"
                    classNames={numberInputClassNames}
                />
                <Input
                    isRequired
                    type="text"
                    label="Organizador"
                    labelPlacement="outside"
                    placeholder="Ingresa tu nombre"
                    value={organizer.input}
                    onValueChange={value => setOrganizer(prev => ({ ...prev, input: value, status: "initial", errorMessage: "" }))}
                    isInvalid={organizer.status === "error"}
                    errorMessage={organizer.errorMessage}
                    variant="bordered"
                    classNames={inputClassNames}
                />
                <DateInput
                    isRequired
                    label="Fecha del evento"
                    labelPlacement="outside"
                    value={eventDate.date ?? null}
                    onChange={value => setEventDate(prev => ({ ...prev, date: value, status: "initial", errorMessage: "" }))}
                    isInvalid={eventDate.status === "error"}
                    errorMessage={eventDate.errorMessage}
                    variant="bordered"
                    startContent={<Icon name="calendar_today" className="text-title-lg text-on-surface-variant" />}
                    classNames={dateInputClassNames}
                />
            </Card>

            <div className="flex flex-wrap gap-gutter-md">
                <Button icon="playing_cards" onClick={handleClick}>Empezar el juego</Button>
                <Button variant="secondary" icon="restart_alt" onClick={handleReset}>Reset</Button>
            </div>
        </GamePage>
    )
}
