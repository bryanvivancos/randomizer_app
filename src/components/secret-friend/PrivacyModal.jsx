import Button from "../ui/Button"
import Icon from "../ui/Icon"
import Modal from "../ui/Modal"

const PrivacyModal = ({ onConfirm, onCancel }) => (
    <Modal labelledBy="privacy-title" describedBy="privacy-message" onClose={onCancel}>
        <span className="inline-flex size-14 items-center justify-center self-center rounded-full bg-primary-container text-on-primary-container">
            <Icon name="lock" className="text-display-lg-mobile" />
        </span>
        <h2 id="privacy-title" className="text-center font-title text-title-lg">Antes de revelar</h2>
        <p id="privacy-message" className="text-center font-body text-body-lg text-balance">
            ¡Que sea un secreto! Antes de continuar, asegúrate de estar en un lugar donde nadie más pueda ver tu pantalla
        </p>
        <div className="flex flex-col-reverse gap-gutter-sm sm:flex-row sm:justify-center">
            <Button variant="tonal" onClick={onCancel}>Cancelar</Button>
            {/* The second click of a double click on the reveal button must not confirm */}
            <Button onClick={(e) => { if (e.detail <= 1) onConfirm() }}>Estoy listo, revelar</Button>
        </div>
    </Modal>
)

export default PrivacyModal
