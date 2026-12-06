# RANDOMIZER APP

## Scripts

- `pnpm dev` — development server
- `pnpm build` / `pnpm preview` — production build
- `pnpm test` — unit tests (Vitest)
- `pnpm lint` — ESLint

## Adding a minigame

Add an entry to `src/data/games.js` and register its route in `src/main.jsx`.
Set `available: false` on the featured entry to show it as coming soon; wrap its route in `AvailableGame` to redirect direct visits.
Colors come from the semantic tokens in `src/index.css`; new icons must be listed in the `icon_names` parameter in `index.html`.

## Secret Friend

Backed by the Supabase Edge Function in `supabase/`. It is disabled unless the build opts in:

| Variable | Purpose |
| --- | --- |
| `VITE_SECRET_FRIEND_ENABLED` | Only the exact value `true` enables the game; otherwise the card shows "Próximamente" and its routes redirect home. |
| `VITE_SUPABASE_URL` | Supabase project URL. The browser calls `<url>/functions/v1/secret-friend` without an API key. |

Both are read at build time. Copy `.env.example` to `.env.local` for local work and never commit real values.

| Route | Screen |
| --- | --- |
| `/#/secret-friend` | Create an exchange and reopen the ones created in this browser |
| `/#/secret-friend/admin/<adminToken>` | Private organizer panel |
| `/#/secret-friend/reveal/<linkToken>` | Individual participant screen |

Privacy against the organizer relies on trust: they know every individual link and the shared password.
Validation rules are shared with the backend in `supabase/functions/_shared/rules.js`.
