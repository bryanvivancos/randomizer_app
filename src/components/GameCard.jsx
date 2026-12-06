import { Link } from "react-router-dom"
import Button from "./ui/Button"
import Card from "./ui/Card"
import Icon from "./ui/Icon"
import { isGameAvailable } from "../data/games"

const GameCard = ({ game }) => {
    const { id, title, description, meta, badge, icon, to, cta, featured } = game
    const available = isGameAvailable(id)

    if (featured) {
        return (
            <Card as="article" className="flex h-full flex-col justify-between gap-gutter-lg md:col-span-2 md:p-8">
                <header className="flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div className="flex flex-wrap items-center gap-gutter-sm">
                            <span className="inline-flex size-11 items-center justify-center rounded-full bg-surface-variant text-primary">
                                <Icon name={icon} className="text-title-lg" />
                            </span>
                            {badge && <span className="whitespace-nowrap rounded-full bg-surface-variant px-3 py-1 font-label text-label-sm text-on-surface-variant">{badge}</span>}
                            {!available && <span className="whitespace-nowrap rounded-full bg-surface-container-high px-3 py-1 font-label text-label-sm text-on-surface-variant">Próximamente</span>}
                        </div>
                        <span className="whitespace-nowrap font-mono text-mono-md tabular-nums text-on-surface-variant">{meta}</span>
                    </div>
                    <h2 className="mt-2 font-headline text-headline-md text-on-surface">{title}</h2>
                </header>
                <p className="max-w-prose text-pretty font-body text-body-md md:text-body-lg text-on-surface-variant">{description}</p>
                <footer>
                    <Button to={available ? to : undefined} disabled={!available} trailingIcon="arrow_forward" className="w-full md:w-auto">{cta}</Button>
                </footer>
            </Card>
        )
    }

    return (
        <Link
            to={to}
            className="group block h-full rounded-xl transition-transform duration-card-hover ease-card-hover hover:-translate-y-1 motion-reduce:hover:translate-y-0"
        >
            <Card className="flex h-full flex-col justify-between gap-gutter-lg">
                <header className="flex items-center justify-between gap-gutter-sm">
                    <span className="inline-flex size-11 items-center justify-center rounded-full bg-surface-container-low text-on-surface">
                        <Icon name={icon} className="text-title-lg" />
                    </span>
                    <span className="font-mono text-mono-md tabular-nums text-on-surface-variant">{meta}</span>
                </header>
                <div className="flex flex-col gap-gutter-sm">
                    <h2 className="font-title text-title-lg text-on-surface">{title}</h2>
                    <p className="text-pretty font-body text-body-md text-on-surface-variant">{description}</p>
                </div>
                <div className="flex items-center justify-between pt-gutter-sm text-primary">
                    <span className="font-label text-label-lg">{cta}</span>
                    <Icon name="arrow_forward" className="text-title-lg transition-transform duration-card-hover group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0" />
                </div>
            </Card>
        </Link>
    )
}

export default GameCard
