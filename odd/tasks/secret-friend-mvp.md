# Secret Friend MVP (Supabase)

Objective: replace the paused Secret Friend game with a Supabase-backed MVP. Branch: `feat/secret-friend-mvp` from `main` (e9528ab). Delivery: `ask-on-risk`. Runner: `pnpm test` (Vitest, test-first), `pnpm lint`, `pnpm build`.

## Specs

S1–S11 are the user's request, verbatim.

### S1 — Contexto

Continúa desde el estado actual del proyecto y recupera las memorias de randomizer_app desde Engram.

El rediseño frontend ya está publicado en producción. Amigo Secreto permanece deshabilitado mientras desarrollamos su nueva versión.

Trabaja siguiendo ODD, utilizando los agentes especializados disponibles y priorizando una implementación funcional, segura y mantenible.

Mantén el stack actual: React, Vite, JavaScript, Tailwind 4, pnpm, Vitest y Vercel. Incorpora Supabase como backend.

### S2 — Sistema de diseño

Utiliza `src/assets/design_system.md` como referencia visual permanente.

- Adapta sus referencias al nombre actual Randomizer y a los componentes React existentes.
- Corrige las referencias a archivos HTML inexistentes y la descripción incompleta del modo oscuro.
- Referencia el documento desde las instrucciones del proyecto.
- Reutiliza los tokens, componentes y estilos existentes.
- Mantén la compatibilidad con modo claro, oscuro, responsive y accesibilidad.

Incluye el documento en el próximo commit correspondiente.

### S3 — Creación del intercambio

El organizador podrá configurar:

- Nombre del intercambio.
- Nombre del organizador.
- Fecha del intercambio.
- Presupuesto y moneda.
- Lista de participantes, entre 3 y 100.
- Nombre de empresa o grupo (opcional).
- Logo de empresa o grupo (opcional, máximo 2 MB antes de comprimir).
- Mensaje personalizado (opcional).
- Contraseña general del intercambio, mínimo 6 caracteres.

El organizador podrá incluirse como participante.

No solicitar correos electrónicos, números telefónicos ni registro de cuentas.

Permite nombres duplicados mediante identificadores internos únicos. Normaliza los espacios y facilita distinguir a los participantes con nombres iguales.

Valida los datos tanto en el frontend como en el backend.

### S4 — Confirmación del sorteo

Antes de realizar el sorteo, muestra un modal obligatorio indicando:

- El sorteo es definitivo.
- No podrán modificarse los participantes ni repetirse las asignaciones.
- El organizador recibirá un enlace privado de administración que deberá guardar.
- Si pierde el enlace y los datos de su navegador, no podrá recuperar el acceso.

Resalta especialmente la advertencia sobre el enlace.

Incluye un checkbox obligatorio mediante el cual el organizador confirme que comprende las condiciones.

El botón de confirmación permanecerá deshabilitado hasta aceptar.

### S5 — Algoritmo

Reemplaza el algoritmo anterior por Fisher-Yates con validación de desarreglo.

Requisitos:

- Ejecutarse exclusivamente en el backend.
- Utilizar aleatoriedad criptográficamente segura y selección uniforme sin sesgo.
- Identificar participantes mediante IDs únicos.
- Ningún participante puede asignarse a sí mismo.
- Cada participante debe dar y recibir exactamente un regalo.
- Todas las asignaciones válidas deben tener la misma probabilidad.
- Evitar recursión y controlar los reintentos.
- Separar la validación del sorteo.
- Ejecutar y persistir el sorteo de manera atómica.
- Prevenir sorteos duplicados por solicitudes repetidas o simultáneas.

No implementar exclusiones personalizadas.

Una vez realizado, el sorteo será inmutable.

### S6 — Panel del organizador

Implementa una pantalla sencilla y responsive, sin dashboard complejo ni inicio de sesión.

Debe mostrar:

- Logo y nombre de empresa o grupo, si existen.
- Información del intercambio.
- Cantidad total de participantes.
- Cantidad de revelaciones realizadas y pendientes.
- Barra de progreso.
- Lista de participantes con su estado: Revelado o Pendiente.
- Botón para copiar el enlace individual.
- Botón para compartirlo manualmente mediante WhatsApp.
- Botón para actualizar el progreso.

No mostrar directamente las asignaciones.

Genera un enlace privado de administración independiente de los enlaces individuales.

Guarda el enlace administrativo en localStorage y permite recuperarlo desde el navegador donde se creó el intercambio.

Muestra permanentemente, en la parte superior del panel, una advertencia destacada indicando que debe guardar el enlace, no compartirlo con los participantes y que no podrá recuperar el acceso si lo pierde junto con los datos del navegador.

Incluye un botón para copiarlo.

No implementar edición, repetición del sorteo, estadísticas avanzadas ni recuperación mediante correo.

### S7 — Experiencia del participante

Cada participante recibirá un enlace individual que el organizador compartirá manualmente.

La pantalla deberá mostrar:

- Logo y nombre de empresa o grupo, cuando existan.
- Nombre del intercambio.
- Nombre del participante.
- Fecha, presupuesto y moneda.
- Mensaje personalizado, cuando exista.
- Input para la contraseña del intercambio.
- Botón «Revelar mi amigo secreto».

Al presionar el botón, muestra un modal de privacidad con el mensaje:

«¡Que sea un secreto! Antes de continuar, asegúrate de estar en un lugar donde nadie más pueda ver tu pantalla».

Incluye las opciones «Cancelar» y «Estoy listo, revelar».

Solicita y muestra la asignación únicamente después de confirmar el modal y validar la contraseña en el backend.

Revela el resultado mediante una animación sutil y permite ocultarlo nuevamente.

El participante podrá consultar su resultado posteriormente utilizando el mismo enlace y contraseña.

Registra la fecha y hora de la primera revelación exitosa mediante revealed_at, sin sobrescribirla en consultas posteriores.

### S8 — Backend e infraestructura

Utiliza:

- Supabase Database para intercambios, participantes y asignaciones.
- Supabase Edge Functions para operaciones seguras.
- Supabase Storage para los logos.
- Supabase Cron para la eliminación de datos expirados.
- Vercel para mantener el frontend.

Trabaja considerando los planes gratuitos.

No utilizar Supabase Auth, Resend ni servicios externos de mensajería.

Diseña el modelo de datos mínimo necesario y versiona las migraciones.

Los intercambios estarán disponibles hasta 30 días después de su fecha. Después, elimina los datos, asignaciones y logos correspondientes.

Los enlaces expirados deberán mostrar un mensaje informativo.

### S9 — Seguridad

- Generar tokens individuales y administrativos criptográficamente seguros de 256 bits.
- No utilizar nombres, empresas ni identificadores consecutivos en los enlaces.
- Almacenar las contraseñas mediante hashing seguro.
- Proteger los tokens almacenados y garantizar que los enlaces individuales puedan recuperarse legítimamente desde el panel, mediante un mecanismo seguro del lado servidor.
- Aplicar RLS restrictivo, permisos mínimos y validaciones en el backend.
- Limitar los intentos fallidos de contraseña a 5 cada 15 minutos, por enlace e IP.
- Implementar protección proporcional contra abusos en la creación de intercambios y subida de imágenes.
- Validar y comprimir los logos.
- No exponer credenciales, contraseñas, tokens ni asignaciones en logs o respuestas no autorizadas.
- No almacenar asignaciones en localStorage.
- Nunca devolver todas las asignaciones al navegador.
- Evitar el almacenamiento en caché de respuestas sensibles.

La privacidad frente al organizador estará basada en la confianza: conoce los enlaces individuales y la contraseña compartida, por lo que podría consultar resultados ajenos. No presentar este modelo como privacidad estricta frente al organizador.

### S10 — Implementación y verificación

Trabaja incrementalmente utilizando los agentes especializados:

1. Modelo de datos, seguridad e infraestructura.
2. Algoritmo y pruebas unitarias.
3. Creación y confirmación del intercambio.
4. Panel del organizador.
5. Pantalla individual de revelación.
6. Integración, expiración y verificación.

Aplica TDD especialmente al algoritmo y las operaciones críticas del backend.

Comprueba nombres duplicados, límites de participantes, equidad, autoasignaciones, persistencia, enlaces inválidos, contraseñas incorrectas, concurrencia, expiración, permisos y privacidad.

Ejecuta tests, lint, build y verificaciones reales en navegador.

Conserva el funcionamiento de los demás minijuegos.

### S11 — Autorizaciones y restricciones

Autorizo la implementación local del MVP y la preparación de las migraciones y configuraciones necesarias.

Crea una rama de trabajo independiente desde main.

Solicita mi intervención cuando necesites crear o configurar recursos en Supabase, aplicar migraciones remotas o establecer credenciales.

No contratar servicios ni generar costos sin autorización.

No habilitar Amigo Secreto públicamente, hacer push ni desplegar hasta que la implementación haya sido verificada y aprobada manualmente.

Registra las decisiones, avances, pruebas y pendientes en Engram. Sincroniza con Engram Cloud cuando esté disponible.

Evita la sobreingeniería y no amplíes el alcance definido.

### S12 — Assumptions (made by the agent, open to user correction)

- Shared rules in `supabase/functions/_shared/rules.js` are the single source for limits, currencies, normalization and validation (browser imports it too).
- Event date: from today up to 2 years ahead. The server compares against yesterday (UTC) to tolerate time zones.
- Data expires 31 days after the event date at 00:00 UTC (available through day 30). Expired but not yet deleted: `expired`. Already deleted: `invalid_link`, whose copy mentions expiry. No tombstones.
- Organizer, when included, is the first participant. Equal names (case-insensitive) are labeled `Name (1)`, `Name (2)`.
- Password attempts are counted per (link, IP) pair: 5 failures per 15 minutes; attempts are reserved atomically before verifying, released on success.
- Creation abuse limits: 5 exchanges per hour and 20 per day per IP; request body capped at 1 MB; logo only accepted as part of creation.
- Secret Friend stays disabled unless `VITE_SECRET_FRIEND_ENABLED=true` at build time (local verification only until approval).
- No custom dependencies in the browser: the frontend calls the Edge Function with `fetch`.

### S13 — Architecture and API contract

Backend (`supabase/`): Postgres + RLS with no policies, nothing granted to `anon`/`authenticated`; only `service_role` through Edge Functions. Atomic creation plus draw in one SQL function with a unique request key hash. Assignments immutable. Private bucket `exchange-logos`; reads through short-lived signed URLs. Link tokens: SHA-256 hash for lookup plus AES-256-GCM ciphertext (key from secret `LINK_ENCRYPTION_KEY`, 32 bytes base64) so the panel can recover them. Admin token: hash for lookup (ciphertext only to replay an idempotent creation). Passwords: salted slow hash with WebCrypto/Node-compatible API (PBKDF2-SHA256, 600000 iterations, constant-time compare). Draw: Fisher-Yates with unbiased CSPRNG integers (rejection sampling), reject and reshuffle until derangement, bounded loop (no recursion). Handlers are runtime-agnostic JS with injected persistence so Vitest covers them; Deno entrypoints stay thin. Expiry: pg_cron + pg_net call function `secret-friend-cleanup` (secret header, values from Vault); it deletes storage objects and rows.

Frontend calls `POST ${VITE_SUPABASE_URL}/functions/v1/secret-friend` with JSON `{ "action": ... }`, no API key (`verify_jwt = false`). Every response has `Cache-Control: no-store`. CORS origins from secret `ALLOWED_ORIGINS` (comma separated).

| action | request | success |
|---|---|---|
| `create` | `requestKey` (32 random bytes, base64url, 43 chars; same key + same payload replays the same result), `acceptedTerms: true`, `exchange` {name, organizerName, eventDate `YYYY-MM-DD`, budget number, currency, participants string[] (without organizer), includeOrganizer boolean, groupName, message, password}, `logo` null or {type, data base64 without data: prefix} | 201 `{ "adminToken" }` |
| `admin` | `adminToken` | `{ exchange: {name, organizerName, eventDate, budget, currency, groupName, message, logoUrl\|null}, participants: [{id, label, revealedAt\|null, linkToken}], totals: {total, revealed, pending} }` |
| `participant` | `linkToken` | `{ exchange: {name, eventDate, budget, currency, groupName, message, logoUrl\|null}, participant: {label} }` |
| `reveal` | `linkToken`, `password` | `{ assignedTo: {label} }`; sets `revealed_at` only once |

Errors: `{ "error": { "code", "fields"?, "remainingAttempts"?, "retryAfterSeconds"? } }` with `invalid_input` 400, `wrong_password` 401, `invalid_link` 404, `request_conflict` 409, `expired` 410, `payload_too_large` 413, `too_many_attempts` 429, `rate_limited` 429, `server_error` 500. User-facing copy lives in the frontend, keyed by `code`; `fields` carries the messages from `rules.js`.

Frontend routes (HashRouter): `/secret-friend` (create), `/secret-friend/admin/:token`, `/secret-friend/reveal/:token`. Individual link: `<origin>/#/secret-friend/reveal/<linkToken>`. localStorage key `secretFriendExchanges`: `[{adminToken, name, createdAt}]`; never assignments, never the password.

Logo: browser accepts PNG/JPEG/WebP up to 2 MB, downscales to max 512 px and re-encodes (WebP/PNG) to at most 512 KB; server checks decoded size, magic bytes and declared type.

Local configuration: `.env.example` (frontend) and `supabase/functions/.env.example` (secrets, placeholders only). Real env files are git-ignored. Nothing is created or applied on a remote Supabase project without the user.


## Tasks

| ID | Task | Specs | Route | Status |
|----|------|-------|-------|--------|
| T0 | Shared validation rules and contract | S3, S9, S12, S13 | inline | done (RED then GREEN, 82/82) |
| T1 | Data model, RLS, storage, cron, config | S8, S9 | delegated (backend writer) | done (b954427; local stack 13/13) |
| T2 | Draw algorithm and crypto helpers | S5, S9 | delegated (backend writer) | done (b954427) |
| T3 | Edge Functions: create, admin, participant, reveal, cleanup | S3–S9, S13 | delegated (backend writer) | done (b954427; RED 5 suites, GREEN) |
| T4 | Creation form, confirmation modal, routes, availability flag | S3, S4, S11, S12, S13 | delegated (frontend writer) | implemented (b0bf693); browser check pending |
| T5 | Organizer panel | S6, S9, S13 | delegated (frontend writer) | implemented (b0bf693); browser check pending |
| T6 | Participant reveal screen | S7, S9, S13 | delegated (frontend writer) | implemented (b0bf693); browser check pending |
| T7 | Design system adaptation, project instructions | S2 | inline | done (d009e8a) |
| T8 | Integration, independent verification, browser checks | S8–S11 | verifier | pending |

## Log

### L1 — Original request (2026-12-05, verbatim)

# Randomizer — Implementación del MVP de Amigo Secreto

## 1. Contexto

Continúa desde el estado actual del proyecto y recupera las memorias de randomizer_app desde Engram.

El rediseño frontend ya está publicado en producción. Amigo Secreto permanece deshabilitado mientras desarrollamos su nueva versión.

Trabaja siguiendo ODD, utilizando los agentes especializados disponibles y priorizando una implementación funcional, segura y mantenible.

Mantén el stack actual: React, Vite, JavaScript, Tailwind 4, pnpm, Vitest y Vercel. Incorpora Supabase como backend.

## 2. Sistema de diseño

Utiliza `src/assets/design_system.md` como referencia visual permanente.

- Adapta sus referencias al nombre actual Randomizer y a los componentes React existentes.
- Corrige las referencias a archivos HTML inexistentes y la descripción incompleta del modo oscuro.
- Referencia el documento desde las instrucciones del proyecto.
- Reutiliza los tokens, componentes y estilos existentes.
- Mantén la compatibilidad con modo claro, oscuro, responsive y accesibilidad.

Incluye el documento en el próximo commit correspondiente.

## 3. Creación del intercambio

El organizador podrá configurar:

- Nombre del intercambio.
- Nombre del organizador.
- Fecha del intercambio.
- Presupuesto y moneda.
- Lista de participantes, entre 3 y 100.
- Nombre de empresa o grupo (opcional).
- Logo de empresa o grupo (opcional, máximo 2 MB antes de comprimir).
- Mensaje personalizado (opcional).
- Contraseña general del intercambio, mínimo 6 caracteres.

El organizador podrá incluirse como participante.

No solicitar correos electrónicos, números telefónicos ni registro de cuentas.

Permite nombres duplicados mediante identificadores internos únicos. Normaliza los espacios y facilita distinguir a los participantes con nombres iguales.

Valida los datos tanto en el frontend como en el backend.

## 4. Confirmación del sorteo

Antes de realizar el sorteo, muestra un modal obligatorio indicando:

- El sorteo es definitivo.
- No podrán modificarse los participantes ni repetirse las asignaciones.
- El organizador recibirá un enlace privado de administración que deberá guardar.
- Si pierde el enlace y los datos de su navegador, no podrá recuperar el acceso.

Resalta especialmente la advertencia sobre el enlace.

Incluye un checkbox obligatorio mediante el cual el organizador confirme que comprende las condiciones.

El botón de confirmación permanecerá deshabilitado hasta aceptar.

## 5. Algoritmo

Reemplaza el algoritmo anterior por Fisher-Yates con validación de desarreglo.

Requisitos:

- Ejecutarse exclusivamente en el backend.
- Utilizar aleatoriedad criptográficamente segura y selección uniforme sin sesgo.
- Identificar participantes mediante IDs únicos.
- Ningún participante puede asignarse a sí mismo.
- Cada participante debe dar y recibir exactamente un regalo.
- Todas las asignaciones válidas deben tener la misma probabilidad.
- Evitar recursión y controlar los reintentos.
- Separar la validación del sorteo.
- Ejecutar y persistir el sorteo de manera atómica.
- Prevenir sorteos duplicados por solicitudes repetidas o simultáneas.

No implementar exclusiones personalizadas.

Una vez realizado, el sorteo será inmutable.

## 6. Panel del organizador

Implementa una pantalla sencilla y responsive, sin dashboard complejo ni inicio de sesión.

Debe mostrar:

- Logo y nombre de empresa o grupo, si existen.
- Información del intercambio.
- Cantidad total de participantes.
- Cantidad de revelaciones realizadas y pendientes.
- Barra de progreso.
- Lista de participantes con su estado: Revelado o Pendiente.
- Botón para copiar el enlace individual.
- Botón para compartirlo manualmente mediante WhatsApp.
- Botón para actualizar el progreso.

No mostrar directamente las asignaciones.

Genera un enlace privado de administración independiente de los enlaces individuales.

Guarda el enlace administrativo en localStorage y permite recuperarlo desde el navegador donde se creó el intercambio.

Muestra permanentemente, en la parte superior del panel, una advertencia destacada indicando que debe guardar el enlace, no compartirlo con los participantes y que no podrá recuperar el acceso si lo pierde junto con los datos del navegador.

Incluye un botón para copiarlo.

No implementar edición, repetición del sorteo, estadísticas avanzadas ni recuperación mediante correo.

## 7. Experiencia del participante

Cada participante recibirá un enlace individual que el organizador compartirá manualmente.

La pantalla deberá mostrar:

- Logo y nombre de empresa o grupo, cuando existan.
- Nombre del intercambio.
- Nombre del participante.
- Fecha, presupuesto y moneda.
- Mensaje personalizado, cuando exista.
- Input para la contraseña del intercambio.
- Botón «Revelar mi amigo secreto».

Al presionar el botón, muestra un modal de privacidad con el mensaje:

«¡Que sea un secreto! Antes de continuar, asegúrate de estar en un lugar donde nadie más pueda ver tu pantalla».

Incluye las opciones «Cancelar» y «Estoy listo, revelar».

Solicita y muestra la asignación únicamente después de confirmar el modal y validar la contraseña en el backend.

Revela el resultado mediante una animación sutil y permite ocultarlo nuevamente.

El participante podrá consultar su resultado posteriormente utilizando el mismo enlace y contraseña.

Registra la fecha y hora de la primera revelación exitosa mediante revealed_at, sin sobrescribirla en consultas posteriores.

## 8. Backend e infraestructura

Utiliza:

- Supabase Database para intercambios, participantes y asignaciones.
- Supabase Edge Functions para operaciones seguras.
- Supabase Storage para los logos.
- Supabase Cron para la eliminación de datos expirados.
- Vercel para mantener el frontend.

Trabaja considerando los planes gratuitos.

No utilizar Supabase Auth, Resend ni servicios externos de mensajería.

Diseña el modelo de datos mínimo necesario y versiona las migraciones.

Los intercambios estarán disponibles hasta 30 días después de su fecha. Después, elimina los datos, asignaciones y logos correspondientes.

Los enlaces expirados deberán mostrar un mensaje informativo.

## 9. Seguridad

- Generar tokens individuales y administrativos criptográficamente seguros de 256 bits.
- No utilizar nombres, empresas ni identificadores consecutivos en los enlaces.
- Almacenar las contraseñas mediante hashing seguro.
- Proteger los tokens almacenados y garantizar que los enlaces individuales puedan recuperarse legítimamente desde el panel, mediante un mecanismo seguro del lado servidor.
- Aplicar RLS restrictivo, permisos mínimos y validaciones en el backend.
- Limitar los intentos fallidos de contraseña a 5 cada 15 minutos, por enlace e IP.
- Implementar protección proporcional contra abusos en la creación de intercambios y subida de imágenes.
- Validar y comprimir los logos.
- No exponer credenciales, contraseñas, tokens ni asignaciones en logs o respuestas no autorizadas.
- No almacenar asignaciones en localStorage.
- Nunca devolver todas las asignaciones al navegador.
- Evitar el almacenamiento en caché de respuestas sensibles.

La privacidad frente al organizador estará basada en la confianza: conoce los enlaces individuales y la contraseña compartida, por lo que podría consultar resultados ajenos. No presentar este modelo como privacidad estricta frente al organizador.

## 10. Implementación y verificación

Trabaja incrementalmente utilizando los agentes especializados:

1. Modelo de datos, seguridad e infraestructura.
2. Algoritmo y pruebas unitarias.
3. Creación y confirmación del intercambio.
4. Panel del organizador.
5. Pantalla individual de revelación.
6. Integración, expiración y verificación.

Aplica TDD especialmente al algoritmo y las operaciones críticas del backend.

Comprueba nombres duplicados, límites de participantes, equidad, autoasignaciones, persistencia, enlaces inválidos, contraseñas incorrectas, concurrencia, expiración, permisos y privacidad.

Ejecuta tests, lint, build y verificaciones reales en navegador.

Conserva el funcionamiento de los demás minijuegos.

## 11. Autorizaciones y restricciones

Autorizo la implementación local del MVP y la preparación de las migraciones y configuraciones necesarias.

Crea una rama de trabajo independiente desde main.

Solicita mi intervención cuando necesites crear o configurar recursos en Supabase, aplicar migraciones remotas o establecer credenciales.

No contratar servicios ni generar costos sin autorización.

No habilitar Amigo Secreto públicamente, hacer push ni desplegar hasta que la implementación haya sido verificada y aprobada manualmente.

Registra las decisiones, avances, pruebas y pendientes en Engram. Sincroniza con Engram Cloud cuando esté disponible.

Evita la sobreingeniería y no amplíes el alcance definido.

### L2 — Writers delivered (2026-12-05)

- Commits: b954427 backend, b0bf693 frontend. Parent run on the combined tree: `pnpm test` 214/214, `pnpm lint` clean, `pnpm build` ok (537.69 kB chunk warning).
- `.env.example` and `supabase/functions/.env.example` NOT created: writes denied by the user's permission settings; not worked around. Pending the user.
- Frontend deviations: no draft persistence or reset in the creation form; `requestKey` kept in memory only; WhatsApp message omits the password; `@heroui/number-input` now unused in package.json.
- Open risks: client IP header behaviour and PBKDF2 CPU time unverified on hosted Supabase.
- Next: independent verification (risk items 1-5), then native review.

### L3 — Verification and review round (2026-12-05)

- User authorized module reviews with per-candidate consent, no commits/push/deploy/Supabase Cloud changes; later asked for proportional review (skip visual/presentation changes).
- Full-range native review refused (`lens_context_budget_exceeded`, 75 files / 5964 lines). Learning saved in Engram (process/small-reviewable-units).
- Independent verifier: no blockers; findings fixed uncommitted in `rules.js` (date window = today + 2 years, budget >= 0.01, control characters and lone surrogates removed). RED 4 tests, GREEN 216/216, lint clean, build ok, integration 13/13.
- Native reviews (scratch worktrees, no commits), all approved with advisories only: M1 DB/RLS (risk, reliability), M2 security handler/crypto (risk), M3 draw + store (risk, reliability), M4+M6 Edge entrypoints, cleanup, logo, integration script (risk, resilience). Frontend not natively reviewed by user's proportionality rule; covered by browser verification.
- Advisories: no total cap per link for password guesses (only per link+IP); NULL `p_assignments` guard fails open (service role only); cleanup cron failures are silent; store network errors untested; unconfigured cleanup returns 500.
- Pending for the user: `.env.example` files (permission denied), hosted checks (IP header, PBKDF2 CPU, CORS), remote Supabase setup, approval to commit the validation fix.

### L4 — Commits and hosted setup (2026-12-05)

- User authorized local commits of the validation fixes and creating both `.env.example` files. The Write tool still refused both paths ("directory denied by your permission settings"); not worked around. The permission rule must be changed by the user, or the files created manually (contents in the earlier hand-backs and `supabase/README.md`).
- `src/assets/design_system.md` and `CLAUDE.md` (which references it) are tracked since d009e8a.
- Hosted setup steps, manual vs CLI split, the four pre-launch checks (client IP header, PBKDF2 CPU, CORS, signed URLs) and the non-blocking findings are in `supabase/README.md`. Nothing remote was run.
