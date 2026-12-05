const variants = {
    default: "bg-surface-container-lowest shadow-card",
    elevated: "bg-surface-container-low",
}

const Card = ({ as = "div", variant = "default", className = "", children, ...props }) => {
    const Tag = as
    return (
    <Tag className={`rounded-xl p-6 md:p-8 text-on-surface ${variants[variant]} ${className}`} {...props}>
        {children}
    </Tag>
    )
}

export default Card
