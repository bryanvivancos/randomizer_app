import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Input, Textarea } from "@heroui/input"
import GamePage from "../components/ui/GamePage"
import Card from "../components/ui/Card"
import Button from "../components/ui/Button"
import Icon from "../components/ui/Icon"
import { dateInputClassNames, inputClassNames, textareaClassNames } from "../components/ui/fieldStyles"
import ConfirmDrawModal from "../components/secret-friend/ConfirmDrawModal"
import ChristmasDecor from "../components/secret-friend/ChristmasDecor"
import DatePickerField from "../components/secret-friend/DatePickerField"
import LogoField from "../components/secret-friend/LogoField"
import PasswordField from "../components/secret-friend/PasswordField"
import Notice from "../components/secret-friend/Notice"
import ParticipantsPreview from "../components/secret-friend/ParticipantsPreview"
import SavedExchanges from "../components/secret-friend/SavedExchanges"
import { CURRENCIES, LIMITS, normalizeText, parseParticipantList } from "../../supabase/functions/_shared/rules.js"
import { saveAdminLink } from "../logic/secret-friend/adminLinks"
import { secretFriendApi } from "../logic/secret-friend/client"
import { buildExchange, createRequestKeeper, todayIso } from "../logic/secret-friend/createRequest"
import { errorMessage } from "../logic/secret-friend/errorCopy"
import { adminPath } from "../logic/secret-friend/links"

const INITIAL_FORM = {
    name: "",
    organizerName: "",
    eventDate: null,
    budget: "",
    currency: CURRENCIES[0],
    participants: "",
    includeOrganizer: true,
    groupName: "",
    message: "",
    password: "",
}

const FIELDS = [...Object.keys(INITIAL_FORM), "logo"]

const selectClassName = "h-12 w-full rounded-[12px] border border-outline bg-surface-container-low px-3 font-body text-body-lg text-on-surface transition-colors duration-state-change hover:border-on-surface-variant group-data-[invalid=true]:border-error"

const focusFirstInvalidField = () => {
    requestAnimationFrame(() => {
        document
            .querySelector('main [data-slot="base"][data-invalid="true"] :is(textarea, select, input:not([type="hidden"]), [role="spinbutton"])')
            ?.focus()
    })
}

const SecretFriend = () => {
    const navigate = useNavigate()
    const [form, setForm] = useState(INITIAL_FORM)
    const [errors, setErrors] = useState({})
    const [logo, setLogo] = useState(null)
    const [logoBusy, setLogoBusy] = useState(false)
    // The validated exchange awaiting confirmation: { exchange, participants } or null
    const [pending, setPending] = useState(null)
    const [submitting, setSubmitting] = useState(false)
    const [modalError, setModalError] = useState("")
    const [formError, setFormError] = useState("")
    const [keeper] = useState(createRequestKeeper)
    const inFlight = useRef(false)
    const mounted = useRef(true)

    useEffect(() => {
        mounted.current = true
        return () => { mounted.current = false }
    }, [])

    const clearError = (field) => setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
    })

    const setField = (field) => (value) => {
        setForm((prev) => ({ ...prev, [field]: value }))
        clearError(field)
        if (field === "includeOrganizer") clearError("participants")
    }

    const fieldProps = (field) => ({
        value: form[field],
        onValueChange: setField(field),
        isInvalid: Boolean(errors[field]),
        errorMessage: errors[field],
        variant: "bordered",
        labelPlacement: "outside",
    })

    const organizer = normalizeText(form.organizerName)
    const includesOrganizer = form.includeOrganizer && organizer !== ""
    const listed = parseParticipantList(form.participants)
    const previewNames = includesOrganizer ? [organizer, ...listed] : listed

    const handleSubmit = (event) => {
        event.preventDefault()
        if (logoBusy || inFlight.current) return

        const { exchange, errors: found, participants } = buildExchange(
            { ...form, eventDate: form.eventDate?.toString() ?? "" },
            { today: todayIso() },
        )
        setErrors(found)
        setFormError("")
        if (Object.keys(found).length > 0) return focusFirstInvalidField()

        setModalError("")
        setPending({ exchange, participants })
    }

    const handleCreateError = (error) => {
        if (error.code === "invalid_input" && error.fields) {
            setErrors(error.fields)
            const unknown = Object.entries(error.fields).filter(([field]) => !FIELDS.includes(field))
            setFormError([errorMessage(error), ...unknown.map(([, text]) => text)].join(" "))
            setPending(null)
            return focusFirstInvalidField()
        }
        if (error.code === "payload_too_large") {
            setFormError(errorMessage(error))
            return setPending(null)
        }
        if (error.code === "request_conflict") keeper.reset()
        const retrySafe = error.code === "network_error" || error.code === "server_error"
        setModalError(`${errorMessage(error)}${retrySafe ? " Puedes reintentar aquí sin duplicar el sorteo." : ""}`)
    }

    const handleConfirm = async () => {
        if (inFlight.current || !pending) return
        inFlight.current = true
        setSubmitting(true)
        setModalError("")
        try {
            const { adminToken } = await secretFriendApi.create(keeper.requestFor(pending.exchange, logo))
            // Saved even if the user already left the page: the link must not be lost
            const saved = saveAdminLink({ adminToken, name: pending.exchange.name, createdAt: new Date().toISOString() })
            keeper.reset()
            if (mounted.current) navigate(adminPath(adminToken), { state: { storageFailed: !saved } })
        } catch (error) {
            if (mounted.current) handleCreateError(error)
        } finally {
            inFlight.current = false
            if (mounted.current) setSubmitting(false)
        }
    }

    return (
        <GamePage
            title="Amigo secreto"
            decoration={<ChristmasDecor />}
            description="Completa los datos, sortea y comparte con cada persona su enlace personal. Sin cuentas ni correos."
        >
            {!secretFriendApi.isConfigured && (
                <Notice tone="error"><p>{errorMessage({ code: "not_configured" })}</p></Notice>
            )}

            <SavedExchanges />

            <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
                <Card className="flex flex-col gap-gutter-md">
                    <h2 className="font-title text-title-lg text-on-surface">Datos del intercambio</h2>
                    <Input isRequired label="Nombre del intercambio" placeholder="Navidad en la oficina" classNames={inputClassNames} {...fieldProps("name")} />
                    <Input isRequired label="Tu nombre (organizas)" placeholder="Ingresa tu nombre" classNames={inputClassNames} {...fieldProps("organizerName")} />
                    <DatePickerField
                        min={todayIso()}
                        isRequired
                        label="Fecha del intercambio"
                        labelPlacement="outside"
                        value={form.eventDate}
                        onChange={setField("eventDate")}
                        isInvalid={Boolean(errors.eventDate)}
                        errorMessage={errors.eventDate}
                        variant="bordered"
                        classNames={dateInputClassNames}
                    />
                    <div className="grid grid-cols-1 items-start gap-gutter-md sm:grid-cols-[minmax(0,1fr)_8rem]">
                        <Input
                            isRequired
                            label="Presupuesto"
                            placeholder="50.00"
                            inputMode="decimal"
                            description="Sin separador de miles y con 2 decimales como máximo."
                            classNames={{ ...inputClassNames, input: `${inputClassNames.input} font-mono` }}
                            {...fieldProps("budget")}
                        />
                        <div data-slot="base" data-invalid={errors.currency ? "true" : undefined} className="group flex flex-col gap-1">
                            <label htmlFor="exchange-currency" className="font-label text-label-lg text-on-surface-variant">Moneda</label>
                            <select
                                id="exchange-currency"
                                value={form.currency}
                                onChange={(e) => setField("currency")(e.target.value)}
                                aria-invalid={errors.currency ? true : undefined}
                                aria-describedby={errors.currency ? "exchange-currency-error" : undefined}
                                className={selectClassName}
                            >
                                {CURRENCIES.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
                            </select>
                            {errors.currency && <p id="exchange-currency-error" className="px-1 font-label text-label-sm text-error">{errors.currency}</p>}
                        </div>
                    </div>
                </Card>

                <Card className="flex flex-col gap-gutter-md">
                    <h2 className="font-title text-title-lg text-on-surface">Participantes</h2>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 font-body text-body-md text-on-surface">
                        <input
                            type="checkbox"
                            checked={form.includeOrganizer}
                            onChange={(e) => setField("includeOrganizer")(e.target.checked)}
                            className="size-5 shrink-0 accent-primary"
                        />
                        Yo también participo
                    </label>
                    <Textarea
                        isRequired
                        label="Lista de participantes"
                        placeholder={"Ana\nLuis\nMaría"}
                        description={`Un nombre por línea, entre ${LIMITS.participantsMin} y ${LIMITS.participantsMax} en total.${form.includeOrganizer ? " No repitas el tuyo: ya está incluido." : ""}`}
                        classNames={textareaClassNames}
                        {...fieldProps("participants")}
                    />
                    <ParticipantsPreview names={previewNames} includesOrganizer={includesOrganizer} />
                </Card>

                <Card className="flex flex-col gap-gutter-md">
                    <h2 className="font-title text-title-lg text-on-surface">Personalización</h2>
                    <Input label="Empresa o grupo (opcional)" placeholder="Equipo de diseño" classNames={inputClassNames} {...fieldProps("groupName")} />
                    <LogoField
                        value={logo}
                        error={errors.logo}
                        onChange={(next) => { setLogo(next); clearError("logo") }}
                        onBusyChange={setLogoBusy}
                    />
                    <Textarea
                        label="Mensaje (opcional)"
                        placeholder="¡Que gane el mejor regalo!"
                        description={`Máximo ${LIMITS.messageMax} caracteres.`}
                        classNames={textareaClassNames}
                        {...fieldProps("message")}
                    />
                </Card>

                <Card className="flex flex-col gap-gutter-md">
                    <h2 className="font-title text-title-lg text-on-surface">Contraseña del intercambio</h2>
                    <PasswordField
                        isRequired
                        autoComplete="new-password"
                        label="Contraseña general"
                        description={`Mínimo ${LIMITS.passwordMin} caracteres. Compártela con los participantes: la necesitarán para ver su resultado.`}
                        classNames={inputClassNames}
                        {...fieldProps("password")}
                    />
                    <Notice>
                        <p>La privacidad frente a quien organiza se basa en la confianza: tendrás los enlaces de todos y la contraseña, así que podrías consultar resultados ajenos.</p>
                    </Notice>
                </Card>

                {formError && <Notice tone="error"><p>{formError}</p></Notice>}

                <Button type="submit" icon="redeem" className="w-full sm:w-auto sm:self-start" disabled={logoBusy || !secretFriendApi.isConfigured}>
                    Realizar sorteo
                </Button>
            </form>

            {pending && (
                <ConfirmDrawModal
                    participantCount={pending.participants.length}
                    submitting={submitting}
                    error={modalError}
                    onConfirm={handleConfirm}
                    onCancel={() => setPending(null)}
                />
            )}
        </GamePage>
    )
}

export default SecretFriend
