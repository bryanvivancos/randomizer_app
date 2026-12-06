# Secret Friend backend

Supabase backs Secret Friend: Postgres (RLS, atomic draw), one public Edge Function `secret-friend`, a cleanup function `secret-friend-cleanup` called hourly by pg_cron, and a private Storage bucket for logos. There is no Supabase Auth and no third-party service.

## Local development

```
supabase start
supabase functions serve --env-file <file>   # see supabase/functions/.env.example for the names
VITE_SECRET_FRIEND_ENABLED=true VITE_SUPABASE_URL=http://127.0.0.1:54321 pnpm dev
node supabase/tests/integration.js            # needs the local stack; serves the functions itself
```

## Creating the hosted project (free plan)

Nothing here has been run. Do it only after the owner approves it.

| # | Step | Who |
|---|------|-----|
| 1 | Create a Supabase account/organization on the free plan and a new project (choose a region and a strong database password, store it in a password manager) | Owner, dashboard |
| 2 | `supabase login` (opens the browser) | Owner |
| 3 | `supabase link --project-ref <ref>` (asks for the database password) | CLI, after step 2 |
| 4 | `supabase db push` applies both migrations: tables, RLS, functions, private bucket, pg_cron, pg_net, hourly job | CLI |
| 5 | `supabase secrets set LINK_ENCRYPTION_KEY="$(openssl rand -base64 32)" ALLOWED_ORIGINS=https://<production-origin> CLEANUP_SECRET="$(openssl rand -base64 48)"` (origin without trailing slash; keep the key stable, changing it breaks existing panels) | CLI; the owner should run it so secret values never enter this session |
| 6 | SQL editor: `select vault.create_secret('https://<ref>.supabase.co','secret_friend_project_url');` and `select vault.create_secret('<same CLEANUP_SECRET>','secret_friend_cleanup_secret');` | Owner, dashboard (values stay out of shell history) |
| 7 | `supabase functions deploy secret-friend secret-friend-cleanup` (`verify_jwt = false` is read from `config.toml`; do not run `supabase config push`) | CLI |
| 8 | Vercel project settings: `VITE_SUPABASE_URL=https://<ref>.supabase.co`; keep `VITE_SECRET_FRIEND_ENABLED` unset or `false` until the checks below pass, then set it to `true` and redeploy (Vite reads it at build time) | Owner, dashboard |
| 9 | `select public.sf_invoke_cleanup();` then check `net._http_response` for a 200 | Owner, SQL editor |

Check the current free-plan limits and inactivity-pause policy in the Supabase documentation before relying on the project.

## Checks required before enabling the game publicly

1. **Client IP header.** Rate limits trust `cf-connecting-ip`, else the last `x-forwarded-for` hop (`functions/_shared/http.js`). Locally a forged `cf-connecting-ip` bypasses both limits. On the hosted function send six wrong passwords while rotating forged `cf-connecting-ip` and `x-forwarded-for` values: the sixth must return 429. If it does not, change the header used before launch.
2. **Password hashing CPU.** PBKDF2-SHA256 with 600000 iterations runs on every creation and every reveal. Create a 100-participant exchange and reveal repeatedly on the hosted function and watch the function logs for CPU or timeout errors.
3. **CORS.** From the production origin the browser must succeed; `curl -H 'Origin: https://evil.example'` must receive no CORS headers (a 400 `invalid_input`). Confirm `ALLOWED_ORIGINS` matches the origin exactly.
4. **Signed logo URLs.** Create an exchange with a logo and confirm `logoUrl` is a `https://<ref>.supabase.co/storage/v1/object/sign/...` URL, renders from the production origin and stops working once it expires. The bucket must stay private. The response also carries `logoUrlExpiresAt` and the browser reloads the page quietly about a minute before it (`src/hooks/useRemoteData.js`).
5. **Password attempts.** Each (link, address) pair gets 5 failures per 15 minutes and each link gets 20 failures per hour across all addresses (`sf_reserve_password_attempt`). Attempts are kept for an hour.
6. **Expiry.** Data stays available through day 30 after the event date and expires at the next UTC midnight (`expires_at = event_date + 31 days`).

## Operational notes

- `supabase storage rm -r ss:///exchange-logos/` also deletes the bucket. To clear logos remove the objects by name, or recreate the bucket from the migration afterwards.
- `supabase link` pins the remote service versions in `supabase/.temp`; if `supabase start` then fails to pull images, delete the version files there.

## Known non-blocking findings

- `sf_create_exchange` guards the assignments count with `jsonb_array_length`, which does not reject SQL `NULL` (service role only).
- A failing or misconfigured cleanup does not make the cron job fail; check `net._http_response` periodically.
- `store.js` network failures and timeouts surface as raw errors and are untested.
- An unconfigured cleanup function answers 500 to unauthenticated callers.
- Bodies of about 6 MB or more get a gateway 504 instead of 413.
- The creation form is not persisted and `requestKey` lives in memory only, so reloading mid-request can leave an orphan exchange.
- `@heroui/number-input` is no longer used.
- Future task: review how the Supabase secrets (`LINK_ENCRYPTION_KEY`, `CLEANUP_SECRET`) are managed, backed up and rotated, and evaluate simpler and safer alternatives. Today the key is stable and cannot be rotated without breaking existing organizer panels.
- Per-link cap (20 failures per hour): whoever holds a participant link can use up its attempts and lock that link for up to an hour. Inherent to a per-link cap; accepted for the MVP.
- Logo renewal depends on the device clock: `useRemoteData` compares `logoUrlExpiresAt` (server time) with `Date.now()`. A clock more than about 9 minutes behind lets the signed URL expire before the reload; a clock ahead reloads every 30 seconds while the page is open. Fix idea: send a relative TTL instead of an absolute time.
- A failed quiet logo renewal is not retried, and `src/hooks/useRemoteData.js` has no automated tests (the project has no DOM test environment yet).
