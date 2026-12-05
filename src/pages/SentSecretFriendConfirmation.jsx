import { Navigate, useLocation, useNavigate } from "react-router-dom"
import GamePage from "../components/ui/GamePage"
import Card from "../components/ui/Card"
import Button from "../components/ui/Button"
import Icon from "../components/ui/Icon"

export const SentSecretFriendConfirmation = () => {
    const { state } = useLocation()
    const navigate = useNavigate()

    if (!state) return <Navigate to="/secret-friend" replace />

    const { asigns, bucket, organizer, eventDate } = state

    // Date months are 0-based, CalendarDate months are 1-based
    const displayedDate = new Date(eventDate.date.year, eventDate.date.month - 1, eventDate.date.day)
    const esDisplayedDate = new Intl.DateTimeFormat("es", {
        weekday: "long", day: "2-digit", month: "long", year: "numeric",
    }).format(displayedDate)

    return (
        <GamePage
            title="Amigo secreto"
            description="El sorteo está listo. Estos son los participantes y los datos del evento."
            backTo="/secret-friend"
            backLabel="Editar datos"
        >
            <Card className="flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-on-surface">Resumen del evento</h2>
                <dl className="grid gap-gutter-md sm:grid-cols-3">
                    <div className="min-w-0 wrap-anywhere">
                        <dt className="font-label text-label-sm text-on-surface-variant">Organizador</dt>
                        <dd className="font-body text-body-lg text-on-surface">{organizer.input}</dd>
                    </div>
                    <div className="min-w-0 wrap-anywhere">
                        <dt className="font-label text-label-sm text-on-surface-variant">Presupuesto</dt>
                        <dd className="font-mono text-body-lg text-on-surface">{bucket.amount}</dd>
                    </div>
                    <div className="min-w-0 wrap-anywhere">
                        <dt className="font-label text-label-sm text-on-surface-variant">Fecha</dt>
                        <dd className="font-mono text-body-lg text-on-surface first-letter:uppercase">{esDisplayedDate}</dd>
                    </div>
                </dl>
            </Card>

            <Card className="flex flex-col gap-gutter-md">
                <h2 className="font-title text-title-lg text-on-surface">Participantes</h2>
                <div className="flex items-start gap-3 rounded-xl bg-surface-variant p-4 text-on-surface-variant">
                    <Icon name="info" className="text-title-lg" />
                    <p className="font-body text-body-md">
                        El envío por correo electrónico estará disponible próximamente.
                    </p>
                </div>
                <ul className="flex flex-col gap-2">
                    {Object.keys(asigns).map(person => (
                        <li key={person} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-low p-3">
                            <span className="min-w-0 wrap-anywhere font-body text-body-md text-on-surface">{person}</span>
                            <div className="ml-auto flex shrink-0 items-center gap-2">
                                <span className="rounded-full bg-surface-variant px-3 py-1 font-label text-label-sm text-on-surface-variant">
                                    Próximamente
                                </span>
                                <Button size="sm" disabled>Enviar</Button>
                            </div>
                        </li>
                    ))}
                </ul>
            </Card>

            <div>
                <Button variant="ghost" icon="arrow_back" onClick={() => navigate(-1)}>Regresar</Button>
            </div>
        </GamePage>
    )
}
