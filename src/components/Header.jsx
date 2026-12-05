import { Link } from "react-router-dom"
import Icon from "./ui/Icon"
import ThemeToggle from "./ThemeToggle"

const Header = () => (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-gutter-md px-gutter-md pb-gutter-sm pt-gutter-lg md:px-page-margin md:pb-gutter-md md:pt-gutter-xl">
        <Link to="/" className="inline-flex items-center gap-gutter-sm rounded-full">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-container text-on-primary-container md:size-9">
                <Icon name="playing_cards" className="text-body-lg md:text-title-lg" />
            </span>
            <span className="font-title text-title-lg text-on-surface">Randomizer</span>
        </Link>

        <div className="flex items-center gap-gutter-sm">
            <span className="hidden min-[360px]:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-surface-container-low px-3 py-1 font-label text-label-sm text-on-surface-variant md:px-3.5 md:py-1.5">
                <Icon name="bolt" className="text-body-md text-primary" />
                <span className="md:hidden">Sin registro</span>
                <span className="hidden md:inline">Acceso directo sin registro</span>
            </span>
            <ThemeToggle />
        </div>
    </header>
)

export default Header
