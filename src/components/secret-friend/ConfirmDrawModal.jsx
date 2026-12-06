import { useState } from "react"
import Button from "../ui/Button"
import Modal from "../ui/Modal"
import ChristmasDecor from "./ChristmasDecor"
import Notice from "./Notice"

// Mandatory confirmation before the irreversible draw.
const ConfirmDrawModal = ({ participantCount, submitting, error, onConfirm, onCancel }) => {
    const [accepted, setAccepted] = useState(false)
    const close = () => { if (!submitting) onCancel() }

    return (
        <Modal labelledBy="confirm-draw-title" describedBy="confirm-draw-terms" onClose={close}>
            <div className="flex items-center justify-between gap-gutter-md">
                <h2 id="confirm-draw-title" className="font-title text-title-lg">Confirma el sorteo</h2>
                <ChristmasDecor />
            </div>
            <div id="confirm-draw-terms" className="flex flex-col gap-gutter-md">
                <ul className="flex list-disc flex-col gap-gutter-sm pl-5 font-body text-body-md">
                    <li>El sorteo es definitivo para los {participantCount} participantes.</li>
                    <li>No podrán modificarse los participantes ni repetirse las asignaciones.</li>
                    <li>Recibirás un enlace privado de administración que deberás guardar.</li>
                </ul>
                <Notice tone="warning" title="Guarda tu enlace de administración">
                    <p>Si pierdes el enlace y los datos de tu navegador, no podrás recuperar el acceso.</p>
                </Notice>
            </div>

            <label className="flex min-h-11 cursor-pointer items-start gap-3 font-body text-body-md">
                <input
                    type="checkbox"
                    required
                    checked={accepted}
                    disabled={submitting}
                    onChange={(e) => setAccepted(e.target.checked)}
                    className="mt-0.5 size-5 shrink-0 accent-primary"
                />
                <span>Comprendo estas condiciones y quiero realizar el sorteo.</span>
            </label>

            {error && <Notice tone="error"><p>{error}</p></Notice>}

            <div className="flex flex-col-reverse gap-gutter-sm sm:flex-row sm:justify-end">
                <Button variant="tonal" disabled={submitting} onClick={close}>Cancelar</Button>
                <Button
                    disabled={!accepted || submitting}
                    // The second click of a double click on the form button must not confirm
                    onClick={(e) => { if (e.detail <= 1) onConfirm() }}
                >
                    {submitting ? "Sorteando…" : "Confirmar sorteo"}
                </Button>
            </div>
            <p className="sr-only" aria-live="polite">{submitting ? "Realizando el sorteo" : ""}</p>
        </Modal>
    )
}

export default ConfirmDrawModal
