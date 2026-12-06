import { useState } from "react"
import { formatBudget, formatEventDate } from "../../logic/secret-friend/format"

const Logo = ({ src, alt }) => {
    const [failed, setFailed] = useState(false)
    if (failed) return null
    return (
        <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="size-16 shrink-0 rounded-md bg-surface-container-low object-contain p-1"
        />
    )
}

export const Detail = ({ term, children, mono = false }) => (
    <div className="min-w-0 wrap-anywhere">
        <dt className="font-label text-label-sm text-on-surface-variant">{term}</dt>
        <dd className={`${mono ? "font-mono tabular-nums" : "font-body"} text-body-lg text-on-surface first-letter:uppercase`}>{children}</dd>
    </div>
)

// Group identity and event data shared by the organizer panel and the reveal screen.
// `children` are extra <Detail> entries.
const ExchangeSummary = ({ exchange, title, children }) => (
    <div className="flex flex-col gap-gutter-md">
        {(exchange.logoUrl || exchange.groupName) && (
            <div className="flex items-center gap-gutter-md">
                {exchange.logoUrl && <Logo key={exchange.logoUrl} src={exchange.logoUrl} alt={`Logo de ${exchange.groupName || exchange.name}`} />}
                {exchange.groupName && <p className="min-w-0 font-label text-label-lg text-on-surface-variant wrap-anywhere">{exchange.groupName}</p>}
            </div>
        )}
        <h2 className="font-title text-title-lg text-on-surface wrap-anywhere">{title}</h2>
        <dl className="grid gap-gutter-md sm:grid-cols-2">
            {children}
            <Detail term="Fecha">{formatEventDate(exchange.eventDate)}</Detail>
            <Detail term="Presupuesto" mono>{formatBudget(exchange.budget, exchange.currency)}</Detail>
        </dl>
        {exchange.message && (
            <div className="rounded-xl bg-surface-container-low p-4">
                <p className="font-label text-label-sm text-on-surface-variant">Mensaje</p>
                <p className="whitespace-pre-line font-body text-body-md text-on-surface wrap-anywhere">{exchange.message}</p>
            </div>
        )}
    </div>
)

export default ExchangeSummary
