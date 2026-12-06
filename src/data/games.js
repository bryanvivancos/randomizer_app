// Single source of truth for the home grid. To add a minigame: add an entry here
// and register its route in src/main.jsx.
export const CATEGORIES = [
    { id: "all", label: "Todos" },
    { id: "grupos", label: "Grupos" },
    { id: "azar", label: "Azar" },
    { id: "navidad", label: "Navidad" },
]

export const GAMES = [
    {
        id: "secret-friend",
        title: "Amigo secreto",
        description: "Pronto podrás repartir parejas al azar para Navidad con los participantes, el presupuesto y la fecha del evento.",
        meta: "Mín. 3 personas",
        badge: "Especial Navidad",
        icon: "redeem",
        to: "/secret-friend",
        cta: "Organizar intercambio",
        categories: ["navidad", "grupos"],
        featured: true,
        // Paused until its functional review: the card shows "Próximamente" and routes redirect home
        available: false,
    },
    {
        id: "roulette",
        title: "Sorteo de grupo",
        description: "Ingresa una lista de participantes y elige uno o varios ganadores en segundos.",
        meta: "Lista de nombres",
        icon: "groups",
        to: "/roulette",
        cta: "Abrir sorteo",
        categories: ["grupos", "azar"],
    },
    {
        id: "rand-num-generator",
        title: "Número aleatorio",
        description: "Define un mínimo y un máximo para sacar un número al azar.",
        meta: "Rango libre",
        icon: "casino",
        to: "/rand-num-generator",
        cta: "Elegir número",
        categories: ["azar"],
    },
]

// Games are available unless their entry says otherwise.
export const isGameAvailable = (id) => {
    const game = GAMES.find((entry) => entry.id === id)
    return Boolean(game) && game.available !== false
}
