# Randomizer countdown, Secret Friend pause and production release
Branch: feat/frontend-redesign. Strategy: single integration into main (publish authorized in L1). Test runner: Vitest (`pnpm test`), `pnpm lint`, `pnpm build`.

## Specs
- S1: Countdown configuration below «Cantidad de ganadores» and before «Sortear ganadores»: quick option 3 seconds (default), quick option 5 seconds, custom option with numeric input; "Validación de segundos enteros positivos"; "Persistencia de la preferencia en localStorage".
- S2: On «Sortear ganadores»: validate participants, winner count and duration; run the existing selection algorithm exactly once; open the modal with an animated countdown showing remaining seconds down to zero; reveal winners in the same modal; run confetti on reveal.
- S3: During countdown: "No mostrar los nombres de los ganadores anticipadamente"; no simultaneous/accidental multiple draws; results unchanged; timers cleaned up when the modal closes or the page is left.
- S4: Keep existing modal design; large countdown typography; subtle transitions; design-system consistency; light/dark/mobile; reduced motion and modal accessibility. Reuse components; separate timer logic from presentation. "No modifiques el algoritmo de selección aleatoria existente."
- S5: Amigo Secreto: keep featured home card, label it «Próximamente», disable access button, redirect /secret-friend and /secret-friend-sent-confirmation to home; keep all code, components, algorithms and tests; manage availability through the registry in src/data/games.js; no new dependencies/systems. No Amigo Secreto improvements.
- S6: Verify with specialized agents and a real browser: 3 s, 5 s, custom, invalid values, one and several winners, reveal + confetti at end, no simultaneous draws, timer cleanup, random number generator, Secret Friend blocked (UI and direct routes), both themes, responsive, accessibility, no redesign regressions. Add tests; run tests, lint, build.
- S7: Publish: Conventional Commits; check remote; integrate feat/frontend-redesign into main; push to GitHub; deploy to production via Vercel; respect Gentle AI reviews; no force push; verify https://randomizer-app-psi.vercel.app/. State any check that cannot be done.
- S8: Record progress in Engram, sync Engram Cloud if credentials exist, summarize; keep session open for Amigo Secreto analysis.

## Tasks
- T1 (S1-S4) countdown logic, settings, modal - inline - done - commit: be326b0, 1a1ba23, db8c250
- T2 (S5) Secret Friend unavailable - inline - done - commit: 5d07d37, 9a5a5eb
- T3 (S6) browser + independent verification - verifier agent - done - RED 3 failed, GREEN 68/68
- T4 (S7) commits, review, merge, push, deploy check - inline - done - main c4c1fce
- T5 (S8) memory, cloud sync, summary - inline - done - cloud sync pending (no token)

## Log
- L1 (2026-12-05) user request (verbatim):
> Implementa una cuenta regresiva configurable antes de revelar los ganadores. Ubica la configuración debajo de «Cantidad de ganadores» y antes del botón «Sortear ganadores». Incluye: Opción rápida de 3 segundos (seleccionada por defecto). Opción rápida de 5 segundos. Opción personalizada con un input numérico para introducir la duración deseada. Validación de segundos enteros positivos. Persistencia de la preferencia en localStorage.
> Al presionar «Sortear ganadores»: Valida los participantes, la cantidad de ganadores y la duración seleccionada. Ejecuta el algoritmo existente de selección de ganadores una sola vez. Abre el modal mostrando una cuenta regresiva animada. Muestra los segundos restantes hasta llegar a cero. Revela los ganadores en el mismo modal. Ejecuta la animación de confeti al revelar los resultados.
> Durante la cuenta regresiva: No mostrar los nombres de los ganadores anticipadamente. Evitar ejecuciones simultáneas o múltiples sorteos accidentales. No modificar los resultados durante el conteo. Limpiar correctamente los temporizadores si se cierra el modal o se abandona la página.
> Diseño: Conserva el diseño del modal existente. Utiliza una tipografía grande y destacada para la cuenta regresiva. Añade transiciones sutiles entre los números y la revelación de los ganadores. Mantén la consistencia con el sistema de diseño actual. Garantiza compatibilidad con modo claro, oscuro y dispositivos móviles. Respeta las preferencias de movimiento reducido y la accesibilidad del modal. Reutiliza los componentes existentes. Separa la lógica del temporizador de la presentación cuando sea conveniente. No modifiques el algoritmo de selección aleatoria existente.
> Deshabilitar temporalmente Amigo Secreto: Conserva su tarjeta destacada en la página principal. Identifícalo como «Próximamente». Deshabilita el botón de acceso. Impide el acceso directo a las rutas /secret-friend y /secret-friend-sent-confirmation, redirigiendo a la página principal. Conserva íntegramente su código, componentes, algoritmos y pruebas. Utiliza el registro de juegos existente en src/data/games.js para gestionar su disponibilidad, sin introducir dependencias ni sistemas innecesarios.
> Verificación final con agentes especializados (list in S6). Publicación en producción: autorizo commits (Conventional Commits), verificar el remoto, integrar feat/frontend-redesign en main, push a GitHub, desplegar en producción mediante Vercel. Respeta las revisiones de Gentle AI cuando correspondan. No utilices force push ni sobrescribas cambios ajenos. Registro de avances en Engram; sincroniza con Engram Cloud si las credenciales están disponibles. Mantén la sesión abierta. No comiences todavía a implementar mejoras en Amigo Secreto.
- L2 decisions (assumptions): no maximum duration (not requested); winner count must be a positive integer, validated outside selectWinner (it would accept 0/negatives); backdrop click ignored during countdown to avoid accidental double-click dismissal.
- L3 (2026-12-05) user: headless Chrome must use `--use-mock-keychain` and an isolated temporary `--user-data-dir`; never access the personal profile or modify the Keychain.
- L4 evidence: lint clean, 68/68 tests, build ok (existing >500 kB warning), 128/128 headless Chrome checks. Independent verifier: no blockers, S1-S6 met. Fixed afterwards: double click cancel/redraw, held Enter, backdrop focus, README wording. Pending: countdown start live-region announcement untested with a real screen reader; reveal "Cerrar" below fold on 568x320 landscape; Safari/Firefox/real devices untested; modal/guard have no committed DOM tests.
- Note: untracked `src/assets/design_system.md` appeared during the session; not part of this feature, left untouched.
- L5 (2026-12-05) native review review-3d5df0ef49b4ceea (reliability, escalation item 6, consent granted): approved and acknowledged. Advisory follow-ups: R3-001 modal/draw/route wiring has no committed DOM test; R3-002 tighten the preference fallback test (assert exact defaults).
- L6 release: main fast-forwarded 98a6d08..c4c1fce and pushed; Vercel deployment 8318780286 success; 128/128 headless Chrome checks against https://randomizer-app-psi.vercel.app/.

## Next iteration
- Amigo Secreto functional review, including the duplicate-names recursion in asignSecretFriend; re-enable via `available` in src/data/games.js.
