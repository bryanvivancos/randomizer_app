import { useState } from "react"
import { Input } from "@heroui/input"
import Icon from "../ui/Icon"

// Password input with an eye button to show or hide what is typed. The value stays in the
// caller's state: this component only switches the input type.
const PasswordField = ({ classNames, ...props }) => {
    const [visible, setVisible] = useState(false)

    return (
        <Input
            {...props}
            type={visible ? "text" : "password"}
            classNames={classNames}
            endContent={
                <button
                    type="button"
                    aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                    aria-pressed={visible}
                    onClick={() => setVisible((current) => !current)}
                    className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-state-change hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-primary"
                >
                    <Icon name={visible ? "visibility_off" : "visibility"} className="text-title-lg" />
                </button>
            }
        />
    )
}

export default PasswordField
