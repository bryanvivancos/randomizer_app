import { useCallback, useEffect } from "react"
import { useLocation, useParams } from "react-router-dom"
import GamePage from "../components/ui/GamePage"
import Card from "../components/ui/Card"
import Button from "../components/ui/Button"
import Icon from "../components/ui/Icon"
import CopyButton from "../components/secret-friend/CopyButton"
import ExchangeSummary, { Detail } from "../components/secret-friend/ExchangeSummary"
import LoadFailure from "../components/secret-friend/LoadFailure"
import ChristmasDecor from "../components/secret-friend/ChristmasDecor"
import Notice from "../components/secret-friend/Notice"
import { useRemoteData } from "../hooks/useRemoteData"
import { secretFriendApi } from "../logic/secret-friend/client"
import { errorMessage, isDeadLink } from "../logic/secret-friend/errorCopy"
import { adminUrl, revealUrl, whatsAppUrl } from "../logic/secret-friend/links"

const Status = ({ revealed }) => (
    <span className={`inline-flex items-center gap-gutter-xs rounded-full px-3 py-1 font-label text-label-sm ${revealed ? "bg-success text-on-success" : "bg-surface-container-high text-on-surface-variant"}`}>
        <Icon name={revealed ? "check_circle" : "schedule"} />
        {revealed ? "Revelado" : "Pendiente"}
    </span>
)

const Progress = ({ totals }) => {
    const ratio = totals.total > 0 ? totals.revealed / totals.total : 0
    return (
        <div
            role="progressbar"
            aria-label="Revelaciones realizadas"
            aria-valuemin={0}
            aria-valuemax={totals.total}
            aria-valuenow={totals.revealed}
            aria-valuetext={`${totals.revealed} de ${totals.total}`}
            className="h-3 w-full overflow-hidden rounded-full bg-surface-container-high"
        >
            <div className="h-full origin-left bg-primary transition-transform duration-surface-enter" style={{ transform: `scaleX(${ratio})` }} />
        </div>
    )
}

const AdminPanel = ({ token }) => {
    const { state } = useLocation()
    const load = useCallback(() => secretFriendApi.admin(token), [token])
    const { data, error, loading, reload } = useRemoteData(load)
    const dead = !data && isDeadLink(error)
    const { origin } = window.location

    // Arriving from the long creation form must show the warning at the top
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    return (
        <GamePage title="Panel del organizador" backTo="/secret-friend" backLabel="Amigo secreto" decoration={<ChristmasDecor />}>
            {!dead && (
                <Notice tone="warning" title="Guarda este enlace de administración">
                    <p>No lo compartas con los participantes. Si lo pierdes junto con los datos de tu navegador, no podrás recuperar el acceso.</p>
                    {state?.storageFailed && <p className="font-label text-label-lg">Este navegador no pudo guardarlo: cópialo ahora.</p>}
                    <div className="flex flex-wrap gap-gutter-sm">
                        <CopyButton text={adminUrl(origin, token)} label="Copiar enlace de administración" />
                    </div>
                </Notice>
            )}

            {!data && loading && <p role="status" className="font-body text-body-lg text-on-surface-variant">Cargando el panel…</p>}
            {!data && !loading && error && <LoadFailure error={error} onRetry={reload} />}

            {data && (
                <>
                    <Card>
                        <ExchangeSummary exchange={data.exchange} title={data.exchange.name}>
                            <Detail term="Organiza">{data.exchange.organizerName}</Detail>
                            <Detail term="Participantes" mono>{data.totals.total}</Detail>
                        </ExchangeSummary>
                    </Card>

                    <Card className="flex flex-col gap-gutter-md">
                        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                            <h2 className="font-title text-title-lg text-on-surface">Progreso</h2>
                            <Button
                                variant="tonal"
                                size="sm"
                                icon="refresh"
                                className={`min-h-11 ${loading ? "opacity-50" : ""}`}
                                // Stays focusable while loading
                                aria-disabled={loading}
                                onClick={() => { if (!loading) reload() }}
                            >
                                {loading ? "Actualizando…" : "Actualizar progreso"}
                            </Button>
                        </div>
                        <Progress totals={data.totals} />
                        <p aria-live="polite" className="font-body text-body-md text-on-surface-variant">
                            Revelaciones realizadas: <span className="font-mono tabular-nums text-on-surface">{data.totals.revealed}</span>
                            {" · "}Pendientes: <span className="font-mono tabular-nums text-on-surface">{data.totals.pending}</span>
                        </p>
                        {error && <Notice tone="error"><p>{errorMessage(error)}</p></Notice>}
                    </Card>

                    <Card className="flex flex-col gap-gutter-md">
                        <h2 className="font-title text-title-lg text-on-surface">Participantes</h2>
                        <p className="font-body text-body-md text-on-surface-variant">
                            Envía a cada persona solo su enlace y comparte la contraseña. Quien tenga ambos puede ver ese resultado.
                        </p>
                        <ul className="flex flex-col gap-gutter-sm">
                            {data.participants.map((participant) => {
                                const link = revealUrl(origin, participant.linkToken)
                                return (
                                    <li key={participant.id} className="flex flex-col gap-gutter-sm rounded-xl bg-surface-container-low p-3">
                                        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                                            <span className="min-w-0 font-body text-body-lg text-on-surface wrap-anywhere">{participant.label}</span>
                                            <Status revealed={Boolean(participant.revealedAt)} />
                                        </div>
                                        <div className="flex flex-wrap items-center gap-gutter-sm">
                                            <CopyButton text={link} label="Copiar enlace" ariaLabel={`Copiar enlace de ${participant.label}`} />
                                            <Button
                                                href={whatsAppUrl({ label: participant.label, exchangeName: data.exchange.name, link })}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                variant="tonal"
                                                size="sm"
                                                icon="send"
                                                className="min-h-11"
                                                aria-label={`Compartir por WhatsApp con ${participant.label} (se abre en otra pestaña)`}
                                            >
                                                Compartir por WhatsApp
                                            </Button>
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>
                    </Card>
                </>
            )}
        </GamePage>
    )
}

// Keyed by token so switching links never shows another exchange's data.
const SecretFriendAdmin = () => {
    const { token } = useParams()
    return <AdminPanel key={token} token={token} />
}

export default SecretFriendAdmin
