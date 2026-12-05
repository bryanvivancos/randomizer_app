import { useState } from "react"
import Card from "../components/ui/Card"
import Chip from "../components/ui/Chip"
import Icon from "../components/ui/Icon"
import GameCard from "../components/GameCard"
import { CATEGORIES, GAMES } from "../data/games"

function App() {
    const [filter, setFilter] = useState("all")
    const visibleGames = GAMES.filter((game) => filter === "all" || game.categories.includes(filter))

    return (
        <div className="flex flex-col gap-gutter-lg py-gutter-lg md:gap-gutter-xl md:py-gutter-xl">
            <section className="flex max-w-2xl flex-col gap-gutter-sm md:gap-gutter-md">
                <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">Elige un juego y empieza en segundos</h1>
                <p className="max-w-prose text-pretty font-body text-body-md md:text-body-lg text-on-surface-variant">
                    Organiza sorteos justos, elige números al azar o reparte el amigo secreto sin cuentas ni descargas.
                </p>
            </section>

            <section className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filtrar minijuegos">
                {CATEGORIES.map((category) => (
                    <Chip key={category.id} active={filter === category.id} onClick={() => setFilter(category.id)}>
                        {category.label}
                    </Chip>
                ))}
            </section>

            <section key={filter} className="grid animate-surface-enter grid-cols-1 items-stretch gap-gutter-md md:grid-cols-3 md:gap-gutter-lg" aria-label="Colección de minijuegos">
                {visibleGames.map((game) => <GameCard key={game.id} game={game} />)}

                {filter === "all" && (
                    <Card as="article" variant="elevated" className="flex h-full flex-col justify-between gap-gutter-sm md:col-span-2 md:flex-row md:items-center md:gap-gutter-lg">
                        <div className="flex max-w-lg flex-col gap-gutter-sm">
                            <div className="flex items-center gap-gutter-sm">
                                <span className="inline-flex size-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant">
                                    <Icon name="extension" className="text-title-lg" />
                                </span>
                                <span className="rounded-full bg-surface-container-high px-3 py-1 font-label text-label-sm text-on-surface-variant">Próximamente</span>
                            </div>
                            <h2 className="mt-1 font-title text-title-lg text-on-surface">Más minijuegos en camino</h2>
                            <p className="text-pretty font-body text-body-md text-on-surface-variant">Este espacio crece contigo: nuevos juegos para decidir en grupo se sumarán más adelante.</p>
                        </div>
                    </Card>
                )}
            </section>
        </div>
    )
}

export default App
