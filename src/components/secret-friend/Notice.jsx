import Icon from "../ui/Icon"

const tones = {
    error: { classes: "bg-error-container text-on-error-container", icon: "error" },
    warning: { classes: "border-2 border-error bg-error-container text-on-error-container", icon: "warning" },
    info: { classes: "bg-surface-variant text-on-surface-variant", icon: "info" },
}

const Notice = ({ tone = "info", title, children, className = "", ...props }) => (
    <div role={tone === "error" ? "alert" : undefined} className={`flex items-start gap-3 rounded-xl p-4 ${tones[tone].classes} ${className}`} {...props}>
        <Icon name={tones[tone].icon} className="text-title-lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-gutter-sm font-body text-body-md wrap-anywhere">
            {title && <p className="font-label text-label-lg">{title}</p>}
            {children}
        </div>
    </div>
)

export default Notice
