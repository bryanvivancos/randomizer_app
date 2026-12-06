import { labelParticipants } from "../../../supabase/functions/_shared/rules.js"

const Badge = ({ children }) => (
    <span className="shrink-0 rounded-full bg-surface-variant px-3 py-1 font-label text-label-sm text-on-surface-variant">{children}</span>
)

// Shows the final list with the labels that tell equal names apart.
const ParticipantsPreview = ({ names, includesOrganizer }) => {
    if (names.length === 0) return null
    const labels = labelParticipants(names)
    const hasDuplicates = labels.some((label, i) => label !== names[i])

    return (
        <div className="flex flex-col gap-gutter-sm">
            <p aria-live="polite" className="font-label text-label-lg text-on-surface-variant">
                Vista previa: <span className="font-mono tabular-nums">{names.length}</span> {names.length === 1 ? "participante" : "participantes"}
            </p>
            {hasDuplicates && (
                <p className="font-body text-body-md text-on-surface-variant">
                    Hay nombres iguales y los numeramos para distinguirlos. Si quieres que se reconozcan mejor, añade un apellido o una inicial.
                </p>
            )}
            <ol tabIndex={0} aria-label="Vista previa de participantes" className="flex max-h-64 flex-col gap-gutter-xs overflow-y-auto rounded-xl">
                {labels.map((label, i) => (
                    <li key={i} className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-md bg-surface-container-low px-3 py-2">
                        <span className="min-w-0 font-body text-body-md text-on-surface wrap-anywhere">{label}</span>
                        <span className="flex gap-gutter-xs">
                            {includesOrganizer && i === 0 && <Badge>Organizas tú</Badge>}
                            {label !== names[i] && <Badge>Nombre repetido</Badge>}
                        </span>
                    </li>
                ))}
            </ol>
        </div>
    )
}

export default ParticipantsPreview
