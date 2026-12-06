import { Navigate } from "react-router-dom"
import { isGameAvailable } from "../data/games"

// Sends direct visits to a paused game back home.
const AvailableGame = ({ id, children }) => (isGameAvailable(id) ? children : <Navigate to="/" replace />)

export default AvailableGame
