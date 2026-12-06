// Subtle Christmas accents for the Secret Friend screens: plain inline SVGs, no assets or
// libraries. Colors come from the theme tokens, so they follow light and dark mode.
// Purely decorative: hidden from assistive technology and never interactive or animated.
const common = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" }

const Snowflake = ({ className }) => (
    <svg {...common} className={className}>
        <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 4.2 12 6.5l2.5-2.3M9.5 19.8 12 17.5l2.5 2.3" />
    </svg>
)

const Star = ({ className }) => (
    <svg {...common} fill="currentColor" strokeWidth={1} className={className}>
        <path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5l-5.4 3 1.2-6-4.5-4.2 6.1-.7z" />
    </svg>
)

const Gift = ({ className }) => (
    <svg {...common} className={className}>
        <path d="M4 11h16v9.5H4zM3 7.5h18V11H3zM12 7.5v13M12 7.5C10.2 4 6.8 4.2 7.2 6.2c.2 1.1 2.6 1.3 4.8 1.3zM12 7.5c1.8-3.5 5.2-3.3 4.8-1.3-.2 1.1-2.6 1.3-4.8 1.3z" />
    </svg>
)

const ChristmasDecor = ({ className = "" }) => (
    <span aria-hidden="true" className={`pointer-events-none inline-flex shrink-0 items-center gap-2 select-none ${className}`}>
        <Snowflake className="size-6 text-primary opacity-60" />
        <Star className="size-4 text-tertiary-container" />
        <Gift className="size-7 text-primary opacity-70" />
        <Star className="hidden size-3 text-tertiary-container opacity-70 sm:block" />
    </span>
)

export default ChristmasDecor
