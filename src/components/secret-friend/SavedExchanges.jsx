import { useState } from "react"
import Button from "../ui/Button"
import Card from "../ui/Card"
import { readAdminLinks } from "../../logic/secret-friend/adminLinks"
import { adminPath } from "../../logic/secret-friend/links"

const createdText = (createdAt) => {
    const date = new Date(createdAt)
    return Number.isNaN(date.getTime()) ? "" : `Creado el ${date.toLocaleDateString("es", { dateStyle: "long" })}`
}

// Exchanges created in this browser, to get back to their private panel.
const SavedExchanges = () => {
    const [entries] = useState(() => readAdminLinks())
    if (entries.length === 0) return null

    return (
        <Card as="section" className="flex flex-col gap-gutter-md" aria-labelledby="saved-exchanges-title">
            <h2 id="saved-exchanges-title" className="font-title text-title-lg text-on-surface">Tus intercambios en este navegador</h2>
            <ul className="flex flex-col gap-gutter-sm">
                {entries.map(({ adminToken, name, createdAt }) => (
                    <li key={adminToken} className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-xl bg-surface-container-low p-3">
                        <div className="min-w-0 wrap-anywhere">
                            <p className="font-body text-body-lg text-on-surface">{String(name || "Intercambio")}</p>
                            <p className="font-label text-label-sm text-on-surface-variant">{createdText(createdAt)}</p>
                        </div>
                        <Button to={adminPath(adminToken)} variant="tonal" size="sm" className="min-h-11" aria-label={`Abrir panel de ${name}`}>Abrir panel</Button>
                    </li>
                ))}
            </ul>
        </Card>
    )
}

export default SavedExchanges
