import { useTheme } from "../hooks/useTheme"
import Icon from "./ui/Icon"

const ThemeToggle = () => {
    const { theme, toggleTheme } = useTheme()
    const isDark = theme === "dark"

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            title={isDark ? "Modo claro" : "Modo oscuro"}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container-high"
        >
            <Icon name={isDark ? "light_mode" : "dark_mode"} className="text-title-lg" />
        </button>
    )
}

export default ThemeToggle
