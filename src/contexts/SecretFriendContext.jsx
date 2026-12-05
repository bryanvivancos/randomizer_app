import { useState } from "react"
import { SecretFriendContext } from "./validationContext"

export const SecretFriendProvider = ({ children }) => {
    const [isValidate, setIsValidate] = useState(false)

    return (
        <SecretFriendContext.Provider value={{ isValidate, setIsValidate }}>
            {children}
        </SecretFriendContext.Provider>
    )
}
