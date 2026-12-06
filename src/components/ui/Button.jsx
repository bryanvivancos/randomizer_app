import { Link } from "react-router-dom"
import Icon from "./Icon"

const base = "inline-flex items-center justify-center gap-2 rounded-full font-body text-label-lg transition-[background-color,color,transform,box-shadow] duration-state-change ease-state-change active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"

const variants = {
    primary: "bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container",
    secondary: "bg-surface-container-lowest text-on-surface-variant shadow-chip hover:bg-surface-container-low",
    tonal: "bg-surface-variant text-on-surface-variant hover:bg-surface-container-high",
    danger: "bg-error-container text-on-error-container hover:brightness-95",
    ghost: "text-on-surface-variant hover:bg-surface-container-low",
}

const sizes = {
    md: "px-6 py-3",
    sm: "px-4 py-2 !text-label-sm",
    icon: "size-10 shrink-0",
}

// Renders a <Link> when `to` is given, an <a> when `href` is given, otherwise a <button>.
const Button = ({ variant = "primary", size = "md", icon, trailingIcon, to, href, className = "", children, type = "button", ...props }) => {
    const classes = `${base} ${variants[variant]} ${sizes[size]} ${className}`
    const content = (
        <>
            {icon && <Icon name={icon} className="text-title-lg" />}
            {children}
            {trailingIcon && <Icon name={trailingIcon} className="text-title-lg" />}
        </>
    )

    if (to) return <Link to={to} className={classes} {...props}>{content}</Link>
    if (href) return <a href={href} className={classes} {...props}>{content}</a>
    return <button type={type} className={classes} {...props}>{content}</button>
}

export default Button
