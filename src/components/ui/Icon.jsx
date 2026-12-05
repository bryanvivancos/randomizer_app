// Material Symbols ligature. Only icons listed in index.html's `icon_names` are downloaded.
const Icon = ({ name, className = "" }) => (
    <span className={`app-icon shrink-0 ${className}`} aria-hidden="true">{name}</span>
)

export default Icon
