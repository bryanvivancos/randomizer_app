# RANDOMIZER APP

## Scripts

- `pnpm dev` — development server
- `pnpm build` / `pnpm preview` — production build
- `pnpm test` — unit tests for the game logic (Vitest)
- `pnpm lint` — ESLint

## Adding a minigame

Add an entry to `src/data/games.js` and register its route in `src/main.jsx`.
Set `available: false` on the featured entry to show it as coming soon; wrap its route in `AvailableGame` to redirect direct visits.
Colors come from the semantic tokens in `src/index.css`; new icons must be listed in the `icon_names` parameter in `index.html`.
