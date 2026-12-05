import { LINKEDIN, INSTAGRAM, GITHUB } from "../CONSTANTS"
import sprite from "/assets/sprite.svg"

const socials = [
    { label: "LinkedIn", href: LINKEDIN, icon: "linkedin" },
    { label: "GitHub", href: GITHUB, icon: "github" },
    { label: "Instagram", href: INSTAGRAM, icon: "instagram" },
]

const Footer = () => (
    <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-gutter-md px-gutter-md py-gutter-md md:px-page-margin md:py-gutter-lg">
        <span className="font-label text-label-sm text-on-surface-variant">
            Randomizer · Minijuegos para decidir en grupo · © {new Date().getFullYear()} Bryan Vivanco
        </span>
        <nav aria-label="Enlaces del autor" className="flex items-center gap-gutter-md">
            {socials.map(({ label, href, icon }) => (
                <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-6 items-center gap-gutter-xs rounded-full py-1 font-label text-label-sm text-on-surface-variant transition-colors duration-state-change hover:text-primary"
                >
                    <svg className="size-4" aria-hidden="true"><use href={`${sprite}#${icon}`} /></svg>
                    {label}
                </a>
            ))}
        </nav>
    </footer>
)

export default Footer
