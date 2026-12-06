# Randomizer

React 19 + Vite + Tailwind 4 minigame hub, JavaScript only, pnpm. Supabase backs Secret Friend; Vercel hosts the frontend.

## Design system

`src/assets/design_system.md` is the permanent visual reference. Read it before any UI work. Reuse the tokens in `src/index.css` and the components in `src/components/ui/`, and keep light mode, dark mode, responsive layouts and accessibility working. UI copy is Spanish; code and docs are English.

## Checks

`pnpm test`, `pnpm lint`, `pnpm build`.

## Delivery

Pushing to `main` deploys to production. Do not push, deploy, enable Secret Friend publicly or touch remote Supabase resources without explicit approval.
