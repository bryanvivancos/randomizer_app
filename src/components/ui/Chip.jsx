const Chip = ({ active = false, className = "", children, ...props }) => (
    <button
        type="button"
        aria-pressed={active}
        className={`inline-flex items-center justify-center rounded-full px-4 py-2 font-label text-label-sm transition-colors duration-state-change ease-state-change ${
            active
                ? "bg-accent text-on-accent"
                : "bg-surface-container-lowest text-on-surface-variant shadow-chip hover:bg-surface-container-low"
        } ${className}`}
        {...props}
    >
        {children}
    </button>
)

export default Chip
