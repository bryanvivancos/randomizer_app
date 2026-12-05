import Button from "../components/ui/Button"

const NotFound = () => (
    <div className="mx-auto flex w-full max-w-2xl animate-surface-enter flex-col items-center gap-gutter-md py-gutter-xl text-center">
        <p className="font-mono text-display-lg-mobile md:text-display-lg tabular-nums text-on-surface-variant">404</p>
        <h1 className="font-display text-title-lg text-on-surface text-balance">Página no encontrada</h1>
        <p className="max-w-prose text-pretty font-body text-body-md text-on-surface-variant">
            La página que buscas no existe o fue movida.
        </p>
        <Button to="/" icon="arrow_back" className="mt-gutter-md">Volver al inicio</Button>
    </div>
)

export default NotFound
