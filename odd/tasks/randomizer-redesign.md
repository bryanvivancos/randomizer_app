# Randomizer frontend redesign
Branch: feat/frontend-redesign (local commits authorized 2026-12-05; no push/deploy). Strategy: ask-on-risk. Test runner: Vitest (to install; `pnpm test`). Stack kept: Vite, React 19, Tailwind 4, pnpm, HeroUI inputs.

## Specs
- S1: Home with Bento Grid, reusable game cards, category filters (Todos/Grupos/Azar/Navidad), Amigo Secreto featured, keep name "Randomizer".
- S2: Redesign all internal screens (Roulette, RandNumGen, SecretFriend, SentSecretFriendConfirmation, NotFound, WinnerModal) with the reference look. Mobile-first, responsive.
- S3: Fonts Space Grotesk (titles), Inter (text), IBM Plex Mono (numeric data). Palette/spacing/radius/transitions from the references. No Tailwind CDN, no copying prototypes.
- S4: Light/dark themes: header toggle, initial OS preference, localStorage persistence, semantic CSS tokens, HeroUI integration, no flash on load, accessible contrast.
- S5: Install Vitest (dev), unit tests for game logic, fix lint errors, remove dead code/unused deps (verified), fix audit bugs.
- S6: Keep algorithms, routes and localStorage keys (inputFields, textValue, secretFriendRaw, bucket, organizer, eventDate). Do NOT implement email sending, private links, Instagram, new games. Do not present incomplete features as working. Ask before substantially changing an algorithm.
- S7: Verify in a real browser (desktop/tablet/mobile, both themes), tests, lint, build. No commits/push/deploy.

## Design vs implementation gaps (reference vs app)
- Reference name "Sortea" -> keep "Randomizer".
- Reference claims not implemented: "exclusiones opcionales y enlaces privados" (Amigo Secreto), "sin repeticiones" (number), limits "3-30 personas", "2-100 nombres", "1-10,000", "Recientes" chip, roulette of teams/dice/turns. -> Copy adapted to real behavior; no invented limits; no Recientes.
- Reference "Sorteo de grupo" = Roulette page; "Numero aleatorio" = RandNumGen. Instagram giveaway card dropped (not implemented; covered by "Mas minijuegos" slot).
- Reference has only light/dark palette; `accent`/`success`/`warning` single value -> dark accent uses inverse-surface pair (documented).
- Icons: Material Symbols (subset via Google Fonts) replace sprite game icons; sprite kept only for footer socials.
- SecretFriend confirmation: Enviar/email are stubs -> disabled and labeled "Proximamente".

- S8: (L6) Independent agent review split by module (frontend code/architecture, visual fidelity, responsive, themes, forms/navigation/persistence, accessibility/regressions, cleanup/deps; special attention to index.html). Fix problems directly related to the redesign (modal keyboard focus, contrast, visual inconsistencies, responsive, regressions). Re-run tests, lint, build, browser checks. Leave app ready for manual local review. Duplicate-names recursion: record as pending, do not fix. No algorithm changes, new features, unnecessary optimizations or stack changes. No commits/push/deploy.

## Tasks
- T1 (S3,S4) tokens, theme, fonts, index.html, ThemeToggle, useTheme - inline - done - commit: e8b7e2e, 979601d
- T2 (S1,S2) shell: Layout/Header/Footer, UI primitives, games registry, Home bento + filters - inline - done - commit: e8b7e2e, 979601d
- T3 (S2,S5) Roulette + WinnerModal - delegated writer - done - commit: 3f53709
- T4 (S2) RandNumGen + NotFound - delegated writer - done - commit: 354a862
- T5 (S2,S5,S6) SecretFriend + Confirmation + bugfixes - delegated writer - done - commit: 182c193
- T6 (S5) Vitest + logic tests - delegated writer - done - commit: 20c5a0f
- T7 (S5) lint, dead code, deps cleanup - inline - done - commit: 020478a, 1115c6f, b7a2af7
- T8 (S7) browser verification, report - inline - done - commit: verified before commit
- T9 (S8) three read-only module reviewers - delegated - done - commit: read-only
- T10 (S8) fixes + re-verification + close - inline - done - commit: 3f53709, 354a862, 182c193, 979601d
Route evidence: T3-T6 are independent units with disjoint edit surfaces, each 100+ lines -> parallel writers.

## Log
- L1 (2026-12-04): user request = "Autorizo la renovacion integral del frontend siguiendo las referencias proporcionadas ... Mantén por ahora el nombre Randomizer ... No realices commits, push ni despliegues hasta recibir mi autorizacion." (full text + 2 reference HTMLs in conversation)
- L2 (2026-12-05) evidence: eslint clean; vitest 41/41; production build ok (JS 584 kB, >500 kB warning); 42/42 Chrome flow checks; screenshots light/dark at 1280/820/390. Vitest pinned to ^3 (v5 needs vite >=6.4).
- L3: fixed during verification: HeroUI errors hidden; invalid borders/labels; modal trapped by page transform (now portal); case-collision context file (renamed validationContext.js); social icons invisible in light.
- L4: independent verifier (escalation item 5): blocker Reset not clearing date -> fixed, rechecked in Chrome. Open: duplicate participant names recurse forever in asignSecretFriend (pre-existing, needs user decision); WinnerModal has no focus trap.
- L5: native review (RDD on, high risk) not started; no commits. Engram Cloud sync pending token.
- L6 (2026-12-05): user = "Continúa sin reportar el rechazo de Gentle AI y conserva las revisiones automáticas activas para futuros cambios. ... Utiliza agentes especializados para realizar una revisión independiente ... Autorizo corregir los problemas directamente relacionados con el rediseño ... Deja registrado como pendiente el problema de recursión infinita cuando existen nombres duplicados en Amigo Secreto. ... No realices commits, push ni despliegues hasta recibir mi autorización."
- L7: native review declined for candidate sha256:f1f8e852 (budget refusal, not reported); review mode stays on. PENDING (deferred by user): duplicate names recurse forever in asignSecretFriend.
- L8 (2026-12-05) fixes after review: modal focus trap/restore/inert, long names and many winners; icon sizing (own .app-icon class, weight 400); field border/placeholder/date-segment contrast; 320px overflow; budget draft persisted while typing; focus first invalid field; theme choice kept without storage; ThemeToggle aria-pressed removed; unused icon names removed. Evidence: eslint clean, vitest 41/41, build ok, 58/58 + 42/42 Chrome checks, frozen offline lockfile ok.
- L9 (2026-12-05): user approved the manual review and authorized small Conventional Commits (exclude .atl/); no push/deploy. Next iteration: Amigo Secreto functional review.
## Pending
- Duplicate names recurse forever in asignSecretFriend (deferred by user to a later iteration).
- Pre-existing: corrupt inputFields/eventDate storage blanks the page; blocked storage in Roulette; 2-digit year accepted as 19xx; participant add/delete focus management; per-route title/focus/scroll.
- Library behaviour: doubled accessible names on some HeroUI fields; budget decimals follow browser locale, "-5" becomes 5.
- Touch targets under 44px (chips 32px, budget steppers 24px); JS chunk > 500 kB; Safari/Firefox/real devices untested.
- Engram Cloud sync (token missing); push/deploy await authorization.

## Next iteration
- Functional review and improvement of Amigo Secreto, including the infinite recursion with duplicate names in asignSecretFriend.
