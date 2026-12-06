import { useCallback, useEffect, useRef, useState } from "react"
import { useParams } from "react-router-dom"
import GamePage from "../components/ui/GamePage"
import Card from "../components/ui/Card"
import Button from "../components/ui/Button"
import Icon from "../components/ui/Icon"
import { inputClassNames } from "../components/ui/fieldStyles"
import ExchangeSummary, { Detail } from "../components/secret-friend/ExchangeSummary"
import ChristmasDecor from "../components/secret-friend/ChristmasDecor"
import PasswordField from "../components/secret-friend/PasswordField"
import LoadFailure from "../components/secret-friend/LoadFailure"
import Notice from "../components/secret-friend/Notice"
import PrivacyModal from "../components/secret-friend/PrivacyModal"
import { useRemoteData } from "../hooks/useRemoteData"
import { secretFriendApi } from "../logic/secret-friend/client"
import { errorMessage, isDeadLink } from "../logic/secret-friend/errorCopy"

const Result = ({ name, onHide }) => {
    const headingRef = useRef(null)

    useEffect(() => {
        headingRef.current.focus({ preventScroll: true })
        headingRef.current.scrollIntoView({ block: "nearest" })
    }, [])

    return (
        <Card className="flex animate-secret-reveal flex-col items-center gap-gutter-md text-center motion-reduce:animate-none">
            <ChristmasDecor />
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                <Icon name="redeem" className="text-display-lg-mobile" />
            </span>
            <h2 ref={headingRef} tabIndex={-1} className="flex w-full min-w-0 flex-col gap-gutter-sm rounded-md">
                <span className="font-label text-label-lg text-on-surface-variant">Te toca regalar a</span>
                <span className="font-display text-display-lg-mobile text-primary wrap-anywhere">{name}</span>
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">Puedes volver a consultarlo con este enlace y la contraseña.</p>
            <Button variant="tonal" icon="visibility_off" onClick={onHide}>Ocultar resultado</Button>
        </Card>
    )
}

const RevealScreen = ({ token }) => {
    const load = useCallback(() => secretFriendApi.participant(token), [token])
    const { data, error, loading, reload } = useRemoteData(load)
    const [password, setPassword] = useState("")
    const [passwordError, setPasswordError] = useState("")
    const [revealError, setRevealError] = useState(null)
    const [confirming, setConfirming] = useState(false)
    const [revealing, setRevealing] = useState(false)
    // The assignment lives only here: never stored, logged or put in history
    const [assignedTo, setAssignedTo] = useState(null)
    const inFlight = useRef(false)
    const passwordRef = useRef(null)
    const restoreFocus = useRef(false)

    useEffect(() => {
        if (assignedTo !== null || !restoreFocus.current) return
        restoreFocus.current = false
        passwordRef.current?.focus()
    }, [assignedTo])

    const handleSubmit = (event) => {
        event.preventDefault()
        if (inFlight.current) return
        setRevealError(null)
        if (!password.trim()) {
            setPasswordError("Ingresa la contraseña del intercambio")
            return passwordRef.current?.focus()
        }
        setPasswordError("")
        setConfirming(true)
    }

    const handleReveal = async () => {
        setConfirming(false)
        if (inFlight.current) return
        inFlight.current = true
        setRevealing(true)
        try {
            const result = await secretFriendApi.reveal(token, password.normalize("NFC"))
            setAssignedTo(result.assignedTo.label)
            setPassword("")
        } catch (failure) {
            if (failure.code === "wrong_password") {
                setPasswordError(errorMessage(failure))
                passwordRef.current?.focus()
            } else {
                setRevealError(failure)
            }
        } finally {
            inFlight.current = false
            setRevealing(false)
        }
    }

    const hide = () => {
        restoreFocus.current = true
        setAssignedTo(null)
    }

    const dead = isDeadLink(revealError) ? revealError : null

    return (
        <GamePage title="Tu amigo secreto" decoration={<ChristmasDecor />}>
            {dead && <LoadFailure error={dead} />}
            {!dead && !data && loading && <p role="status" className="font-body text-body-lg text-on-surface-variant">Cargando tu invitación…</p>}
            {!dead && !data && !loading && error && <LoadFailure error={error} onRetry={reload} />}

            {!dead && data && (
                <>
                    <Card>
                        <ExchangeSummary exchange={data.exchange} title={data.exchange.name}>
                            <div className="sm:col-span-2">
                                <Detail term="Participante">{data.participant.label}</Detail>
                            </div>
                        </ExchangeSummary>
                    </Card>

                    {assignedTo !== null ? (
                        <Result name={assignedTo} onHide={hide} />
                    ) : (
                        <Card>
                            <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
                                <PasswordField
                                    ref={passwordRef}
                                    isRequired
                                    autoComplete="off"
                                    label="Contraseña del intercambio"
                                    labelPlacement="outside"
                                    placeholder="Ingresa la contraseña"
                                    description="Te la comparte quien organiza."
                                    value={password}
                                    onValueChange={(value) => { setPassword(value); setPasswordError("") }}
                                    isReadOnly={revealing}
                                    isInvalid={Boolean(passwordError)}
                                    errorMessage={passwordError}
                                    variant="bordered"
                                    classNames={inputClassNames}
                                />
                                {revealError && <Notice tone="error"><p>{errorMessage(revealError)}</p></Notice>}
                                {/* Stays focusable while loading; the submit handler blocks repeats */}
                                <Button type="submit" icon="visibility" aria-disabled={revealing} className={revealing ? "opacity-50" : ""}>
                                    {revealing ? "Revelando…" : "Revelar mi amigo secreto"}
                                </Button>
                            </form>
                        </Card>
                    )}
                </>
            )}

            {confirming && <PrivacyModal onConfirm={handleReveal} onCancel={() => setConfirming(false)} />}
        </GamePage>
    )
}

// Keyed by token so a revealed name never carries over to another link.
const SecretFriendReveal = () => {
    const { token } = useParams()
    return <RevealScreen key={token} token={token} />
}

export default SecretFriendReveal
