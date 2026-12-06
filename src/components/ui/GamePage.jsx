import Button from "./Button"

// Shared frame for every game screen: back link, title, description and content.
const GamePage = ({ title, description, backTo = "/", backLabel = "Todos los juegos", decoration = null, children }) => (
    <div className="mx-auto flex w-full max-w-2xl animate-surface-enter flex-col gap-gutter-lg py-gutter-lg md:py-gutter-xl">
        <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md">
                <Button to={backTo} variant="ghost" size="sm" icon="arrow_back" className="-ml-4 self-start">
                    {backLabel}
                </Button>
                {decoration}
            </div>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">{title}</h1>
            {description && <p className="max-w-prose text-pretty font-body text-body-md md:text-body-lg text-on-surface-variant">{description}</p>}
        </div>
        {children}
    </div>
)

export default GamePage
