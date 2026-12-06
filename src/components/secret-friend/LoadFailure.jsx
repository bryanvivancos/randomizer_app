import Button from "../ui/Button"
import Notice from "./Notice"
import { errorMessage, isDeadLink } from "../../logic/secret-friend/errorCopy"

// Failed load of a private link: dead links are final, anything else can be retried.
const LoadFailure = ({ error, onRetry }) => (
    <>
        <Notice tone={isDeadLink(error) ? "info" : "error"} title={isDeadLink(error) ? "Enlace no disponible" : undefined}>
            <p>{errorMessage(error)}</p>
        </Notice>
        <div>
            {isDeadLink(error) || error.code === "not_configured"
                ? <Button to="/" icon="arrow_back">Volver al inicio</Button>
                : <Button icon="refresh" onClick={onRetry}>Reintentar</Button>}
        </div>
    </>
)

export default LoadFailure
