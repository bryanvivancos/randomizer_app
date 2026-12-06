// End-to-end checks against the LOCAL Supabase stack. Not part of `pnpm test`.
//
//   supabase start
//   node supabase/tests/integration.js
//
// The script serves the functions with fake secrets, talks to the local database
// through `docker exec` and deletes every expired local exchange.
import { execFileSync, spawn } from 'node:child_process'
import { createHmac, randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../..', import.meta.url))
const projectId = readFileSync(join(root, 'supabase/config.toml'), 'utf8').match(/^project_id\s*=\s*"([^"]+)"/m)[1]

const status = Object.fromEntries(execFileSync('supabase', ['status', '-o', 'env'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n')
    .map((line) => line.match(/^([A-Z0-9_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((match) => [match[1], match[2]]))

const API = status.API_URL
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(API ?? '')) throw new Error('This script only runs against a local stack')

const ORIGIN = 'http://localhost:5173'
const CLEANUP_SECRET = 'local-fake-cleanup-secret-0000'
const PASSWORD = 'local-fake-password'
const FAKE_ENV = {
    LINK_ENCRYPTION_KEY: Buffer.alloc(32, 'local-fake-key').toString('base64'),
    ALLOWED_ORIGINS: ORIGIN,
    CLEANUP_SECRET,
    PUBLIC_SUPABASE_URL: API,
}
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

const psql = (sql) => execFileSync(
    'docker',
    ['exec', '-i', `supabase_db_${projectId}`, 'psql', '-U', 'postgres', '-d', 'postgres', '-tAq', '-v', 'ON_ERROR_STOP=1'],
    { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] },
).trim()

const token = () => randomBytes(32).toString('base64url')
const randomIp = () => `10.${[...randomBytes(3)].join('.')}`
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const sha256 = async (text) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).toString('hex')

const call = async (body, { ip = randomIp(), fn = 'secret-friend', headers = {}, method = 'POST' } = {}) => {
    const response = await fetch(`${API}/functions/v1/${fn}`, {
        method,
        headers: { 'content-type': 'application/json', origin: ORIGIN, ...(ip && { 'cf-connecting-ip': ip }), ...headers },
        body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    })
    const text = await response.text()
    let json = null
    try {
        json = JSON.parse(text)
    } catch {
        // Non JSON bodies are asserted on by status.
    }
    return { status: response.status, headers: response.headers, body: json, text }
}

const eventDate = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10)
const creation = ({ participants = ['Ana', 'Ana', 'Beto', 'Caro'], logo = null } = {}) => ({
    action: 'create',
    requestKey: token(),
    acceptedTerms: true,
    exchange: {
        name: 'Integration exchange',
        organizerName: 'Marta',
        eventDate,
        budget: 49.9,
        currency: 'PEN',
        participants,
        includeOrganizer: true,
        groupName: 'Local QA',
        message: 'Line one\nLine two',
        password: PASSWORD,
    },
    logo,
})

const create = async (body = creation()) => {
    const created = await call(body)
    assert.equal(created.status, 201, created.text)
    const admin = await call({ action: 'admin', adminToken: created.body.adminToken })
    assert.equal(admin.status, 200, admin.text)
    return { adminToken: created.body.adminToken, admin: admin.body }
}

const exchangeIdOf = async (adminToken) => psql(`select id from public.sf_exchanges where admin_token_hash = '${await sha256(adminToken)}';`)
const countObjects = (exchangeId) => Number(psql(`select count(*) from storage.objects where bucket_id = 'exchange-logos' and name like '${exchangeId}.%';`))

const checks = []
const check = (name, run) => checks.push({ name, run })
const state = { secrets: [PASSWORD] }

check('anon and authenticated cannot read tables, call functions or reach logos', async () => {
    const { adminToken, admin } = await create(creation({ logo: { type: 'image/png', data: PNG } }))
    Object.assign(state, { adminToken, admin, exchangeId: await exchangeIdOf(adminToken) })
    state.secrets.push(adminToken, ...admin.participants.map((p) => p.linkToken))

    const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
    const unsigned = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 600 })}`
    const authenticated = `${unsigned}.${createHmac('sha256', status.JWT_SECRET).update(unsigned).digest('base64url')}`

    assert.ok(status.ANON_KEY && status.PUBLISHABLE_KEY && status.JWT_SECRET, 'local API keys are required')
    const bearerOf = (apikey, bearer) => ({ apikey, authorization: `Bearer ${bearer}`, 'content-type': 'application/json' })
    for (const headers of [
        bearerOf(status.ANON_KEY, status.ANON_KEY),
        bearerOf(status.ANON_KEY, authenticated),
        { apikey: status.PUBLISHABLE_KEY, 'content-type': 'application/json' },
    ]) {
        for (const table of ['sf_exchanges', 'sf_participants', 'sf_assignments', 'sf_creation_events', 'sf_password_attempts']) {
            const response = await fetch(`${API}/rest/v1/${table}?select=*`, { headers })
            assert.equal((await response.json()).code, '42501', `${table} must be denied`)
        }
        const calls = {
            sf_find_creation: { p_request_key_hash: 'x' },
            sf_reserve_creation: { p_ip_hash: 'x', p_request_key_hash: 'x' },
            sf_create_exchange: { p_request_key_hash: 'x', p_fingerprint: 'x', p_exchange: {}, p_participants: [], p_assignments: [] },
            sf_get_admin: { p_admin_token_hash: 'x' },
            sf_get_participant: { p_link_token_hash: 'x' },
            sf_reserve_password_attempt: { p_link_token_hash: 'x', p_ip_hash: 'x' },
            sf_release_password_attempt: { p_attempt_id: 1 },
            sf_reveal: { p_link_token_hash: 'x' },
            sf_list_expired: { p_limit: 1 },
            sf_delete_expired: { p_ids: [] },
            sf_list_orphan_logos: { p_limit: 1 },
            sf_purge_rate_limits: {},
            sf_invoke_cleanup: {},
        }
        for (const [name, args] of Object.entries(calls)) {
            const response = await fetch(`${API}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(args) })
            assert.equal((await response.json()).code, '42501', `${name} must be denied`)
        }

        const path = psql(`select logo_path from public.sf_exchanges where id = '${state.exchangeId}';`)
        for (const url of [`object/exchange-logos/${path}`, `object/public/exchange-logos/${path}`, `object/authenticated/exchange-logos/${path}`]) {
            assert.equal((await fetch(`${API}/storage/v1/${url}`, { headers })).ok, false, `${url} must be denied`)
        }
        const list = await fetch(`${API}/storage/v1/object/list/exchange-logos`, { method: 'POST', headers, body: JSON.stringify({ prefix: '' }) })
        const listed = await list.json()
        assert.ok(!list.ok || listed.length === 0, 'listing must expose nothing')
        const upload = await fetch(`${API}/storage/v1/object/exchange-logos/anon.png`, { method: 'POST', headers: { ...headers, 'content-type': 'image/png' }, body: Buffer.from(PNG, 'base64') })
        assert.equal(upload.ok, false, 'upload must be denied')
    }
})

check('service_role has no table access and assignments are immutable', async () => {
    const headers = { apikey: status.SERVICE_ROLE_KEY, authorization: `Bearer ${status.SERVICE_ROLE_KEY}` }
    for (const method of ['GET', 'DELETE']) {
        const response = await fetch(`${API}/rest/v1/sf_assignments?giver_id=not.is.null`, { method, headers })
        assert.equal((await response.json()).code, '42501')
    }
    for (const sql of [
        `update public.sf_assignments set receiver_id = receiver_id where exchange_id = '${state.exchangeId}';`,
        `delete from public.sf_assignments where exchange_id = '${state.exchangeId}';`,
        'truncate public.sf_assignments;',
    ]) {
        assert.throws(() => psql(sql), /assignments are immutable/)
    }
    const flags = psql("select count(*) from pg_class where relname like 'sf\\_%' and relkind = 'r' and relrowsecurity;")
    assert.equal(flags, '5')
    assert.equal(psql("select count(*) from pg_policies where tablename like 'sf\\_%';"), '0')
})

check('the stored draw is a derangement and no secret is stored in clear text', async () => {
    const [rows, self, givers, receivers] = psql(`
        select count(*), count(*) filter (where giver_id = receiver_id), count(distinct giver_id), count(distinct receiver_id)
        from public.sf_assignments where exchange_id = '${state.exchangeId}';`).split('|').map(Number)
    assert.deepEqual([rows, self, givers, receivers], [5, 0, 5, 5])

    const dump = psql(`
        select row_to_json(e)::text from public.sf_exchanges e where id = '${state.exchangeId}';
        select row_to_json(p)::text from public.sf_participants p where exchange_id = '${state.exchangeId}';`)
    for (const secret of state.secrets) assert.ok(!dump.includes(secret))
    assert.match(dump, /pbkdf2-sha256\$600000\$/)
})

check('a draw that breaks the rules is rejected as a whole', async () => {
    const id = crypto.randomUUID()
    const people = [0, 1, 2].map((position) => ({ id: crypto.randomUUID(), position, label: `P${position}`, linkTokenHash: token(), linkTokenCipher: 'x' }))
    const pair = (a, b) => ({ giverId: people[a].id, receiverId: people[b].id })
    for (const assignments of [[pair(0, 0), pair(1, 2), pair(2, 1)], [pair(0, 1), pair(1, 0), pair(2, 0)], [pair(0, 1), pair(1, 0)]]) {
        const response = await fetch(`${API}/rest/v1/rpc/sf_create_exchange`, {
            method: 'POST',
            headers: { apikey: status.SERVICE_ROLE_KEY, authorization: `Bearer ${status.SERVICE_ROLE_KEY}`, 'content-type': 'application/json' },
            body: JSON.stringify({
                p_request_key_hash: token(),
                p_fingerprint: 'x',
                p_exchange: { id, adminTokenHash: token(), adminTokenCipher: 'x', name: 'n', organizerName: 'o', eventDate, budget: 1, currency: 'PEN', groupName: '', message: '', passwordHash: 'x', logoPath: null, expiresAt: `${eventDate}T00:00:00Z` },
                p_participants: people,
                p_assignments: assignments,
            }),
        })
        assert.equal(response.ok, false)
        assert.equal(psql(`select count(*) from public.sf_exchanges where id = '${id}';`), '0')
    }
})

check('panel, participant page, signed logo, CORS and no-store', async () => {
    const { adminToken, admin } = state
    assert.deepEqual(admin.participants.map((p) => p.label), ['Marta', 'Ana (1)', 'Ana (2)', 'Beto', 'Caro'])
    assert.equal(admin.exchange.eventDate, eventDate)
    assert.equal(admin.exchange.budget, 49.9)
    assert.equal(admin.exchange.message, 'Line one\nLine two')
    assert.deepEqual(admin.totals, { total: 5, revealed: 0, pending: 5 })

    const logo = await fetch(admin.exchange.logoUrl)
    assert.equal(logo.status, 200)
    assert.equal(logo.headers.get('content-type'), 'image/png')
    assert.deepEqual(Buffer.from(await logo.arrayBuffer()), Buffer.from(PNG, 'base64'))

    const response = await call({ action: 'admin', adminToken })
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.doesNotMatch(response.text, /assign|password|receiver|hash|cipher/i)

    // The local gateway overrides CORS headers, so the function's own policy is
    // checked on the edge runtime directly (hosted projects forward these headers).
    const direct = (origin) => execFileSync('docker', [
        'exec', `supabase_db_${projectId}`, 'curl', '-s', '-D', '-', '-o', '/dev/null', '-X', 'OPTIONS',
        '-H', `origin: ${origin}`, `http://supabase_edge_runtime_${projectId}:8081/secret-friend`,
    ], { encoding: 'utf8' }).toLowerCase()
    assert.match(direct(ORIGIN), new RegExp(`access-control-allow-origin: ${ORIGIN}`))
    assert.match(direct(ORIGIN), /cache-control: no-store/)
    assert.doesNotMatch(direct('https://evil.example'), /access-control-allow-origin/)

    const foreign = await call(creation(), { headers: { origin: 'https://evil.example' } })
    assert.equal(foreign.status, 400)

    const page = await call({ action: 'participant', linkToken: admin.participants[1].linkToken })
    assert.equal(page.status, 200)
    assert.deepEqual(page.body.participant, { label: 'Ana (1)' })
    assert.equal(page.headers.get('cache-control'), 'no-store')
    assert.equal((await call({ action: 'participant', linkToken: token() })).status, 404)
    assert.equal((await call({ action: 'admin', adminToken: 'nope' })).body.error.code, 'invalid_link')
})

check('reveal returns the stored assignment and keeps the first revealed_at', async () => {
    const [giver] = state.admin.participants
    const expected = psql(`select r.label from public.sf_assignments a join public.sf_participants r on r.id = a.receiver_id where a.giver_id = '${giver.id}';`)
    const ip = randomIp()
    const first = await call({ action: 'reveal', linkToken: giver.linkToken, password: PASSWORD }, { ip })
    assert.deepEqual(first.body, { assignedTo: { label: expected } })
    const stamp = psql(`select revealed_at from public.sf_participants where id = '${giver.id}';`)
    assert.ok(stamp)
    const again = await Promise.all(Array.from({ length: 4 }, () => call({ action: 'reveal', linkToken: giver.linkToken, password: PASSWORD }, { ip })))
    for (const response of again) assert.deepEqual(response.body, first.body)
    assert.equal(psql(`select revealed_at from public.sf_participants where id = '${giver.id}';`), stamp)
    const { body } = await call({ action: 'admin', adminToken: state.adminToken })
    assert.deepEqual(body.totals, { total: 5, revealed: 1, pending: 4 })
})

check('25 concurrent wrong passwords: exactly 5 are verified, then the pair is blocked', async () => {
    const { linkToken } = state.admin.participants[2]
    const ip = randomIp()
    const attempt = (password) => call({ action: 'reveal', linkToken, password }, { ip })
    const responses = await Promise.all(Array.from({ length: 25 }, () => attempt('definitely-wrong')))
    const wrong = responses.filter((r) => r.status === 401)
    assert.equal(wrong.length, 5, responses.map((r) => r.status).join())
    assert.deepEqual(wrong.map((r) => r.body.error.remainingAttempts).sort(), [0, 1, 2, 3, 4])
    assert.equal(responses.filter((r) => r.status === 429 && r.body.error.code === 'too_many_attempts').length, 20)

    const blocked = await attempt(PASSWORD)
    assert.equal(blocked.status, 429)
    assert.ok(blocked.body.error.retryAfterSeconds > 800 && blocked.body.error.retryAfterSeconds <= 900)
    assert.equal((await call({ action: 'reveal', linkToken, password: PASSWORD })).status, 200, 'another address is not blocked')

    psql(`update public.sf_password_attempts set created_at = created_at - interval '16 minutes' where link_token_hash = '${await sha256(linkToken)}';`)
    assert.equal((await attempt(PASSWORD)).status, 200, 'the block ends after the window')
})

check('rotating addresses cannot exceed 20 failures per hour for one link', async () => {
    const { linkToken } = state.admin.participants[4]
    const responses = await Promise.all(Array.from({ length: 30 }, () => call({ action: 'reveal', linkToken, password: 'definitely-wrong' })))
    assert.equal(responses.filter((r) => r.status === 401).length, 20, responses.map((r) => r.status).join())
    const blocked = await call({ action: 'reveal', linkToken, password: PASSWORD })
    assert.equal(blocked.status, 429)
    assert.ok(blocked.body.error.retryAfterSeconds > 3000 && blocked.body.error.retryAfterSeconds <= 3600)
    psql(`update public.sf_password_attempts set created_at = created_at - interval '61 minutes' where link_token_hash = '${await sha256(linkToken)}';`)
    assert.equal((await call({ action: 'reveal', linkToken, password: PASSWORD })).status, 200, 'the block ends after the window')
})

check('a client cannot dodge the limit by forging x-forwarded-for', async () => {
    const { linkToken } = state.admin.participants[3]
    const statuses = []
    for (let i = 0; i < 6; i += 1) {
        const response = await call({ action: 'reveal', linkToken, password: 'definitely-wrong' }, { ip: '', headers: { 'x-forwarded-for': randomIp() } })
        statuses.push(response.status)
    }
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429])
})

check('10 concurrent creations with one key: one exchange, one token, one logo', async () => {
    const body = creation({ logo: { type: 'image/png', data: PNG } })
    const ip = randomIp()
    const before = Number(psql("select count(*) from storage.objects where bucket_id = 'exchange-logos';"))
    const responses = await Promise.all(Array.from({ length: 10 }, () => call(body, { ip })))
    assert.deepEqual(responses.map((r) => r.status), Array(10).fill(201), responses.map((r) => r.text).join())
    assert.equal(new Set(responses.map((r) => r.body.adminToken)).size, 1)
    assert.equal(psql(`select count(*) from public.sf_exchanges where request_key_hash = '${await sha256(body.requestKey)}';`), '1')
    const id = await exchangeIdOf(responses[0].body.adminToken)
    assert.equal(countObjects(id), 1)
    assert.equal(Number(psql("select count(*) from storage.objects where bucket_id = 'exchange-logos';")), before + 1)

    const conflict = await call({ ...body, exchange: { ...body.exchange, name: 'Changed' } }, { ip })
    assert.equal(conflict.status, 409)
    assert.deepEqual(conflict.body, { error: { code: 'request_conflict' } })
})

check('9 concurrent creations from one address: exactly 5 succeed', async () => {
    const ip = randomIp()
    const responses = await Promise.all(Array.from({ length: 9 }, () => call(creation(), { ip })))
    assert.equal(responses.filter((r) => r.status === 201).length, 5, responses.map((r) => r.status).join())
    const limited = responses.filter((r) => r.status === 429)
    assert.equal(limited.length, 4)
    assert.ok(limited.every((r) => r.body.error.code === 'rate_limited' && r.body.error.retryAfterSeconds > 0))
})

check('limits: 100 participants work, 101, bad logos and bodies over 1 MB do not', async () => {
    const names = (n) => Array.from({ length: n }, (_, i) => `Person ${i}`)
    const body = creation({ participants: names(99) })
    const started = Date.now()
    const { admin } = await create(body)
    console.log(`      created and loaded 100 participants in ${Date.now() - started} ms`)
    assert.equal(admin.participants.length, 100)
    assert.equal((await call(creation({ participants: names(100) }))).status, 400)
    assert.ok((await call(creation({ logo: { type: 'image/jpeg', data: PNG } }))).body.error.fields.logo)
    const huge = await call(JSON.stringify({ action: 'create', padding: 'x'.repeat(1024 * 1024) }))
    assert.equal(huge.status, 413)
    assert.equal(huge.body.error.code, 'payload_too_large')
})

check('expired links report expired and cron cleanup removes rows and storage objects', async () => {
    const { adminToken, admin, exchangeId } = state
    const logoUrl = (await call({ action: 'admin', adminToken })).body.exchange.logoUrl
    psql(`update public.sf_exchanges set expires_at = now() - interval '1 second' where id = '${exchangeId}';`)
    const { linkToken } = admin.participants[0]
    for (const body of [{ action: 'admin', adminToken }, { action: 'participant', linkToken }, { action: 'reveal', linkToken, password: PASSWORD }]) {
        const response = await call(body)
        assert.equal(response.status, 410)
        assert.deepEqual(response.body, { error: { code: 'expired' } })
    }

    const orphan = `${crypto.randomUUID()}.png`
    const upload = await fetch(`${API}/storage/v1/object/exchange-logos/${orphan}`, {
        method: 'POST',
        headers: { apikey: status.SERVICE_ROLE_KEY, authorization: `Bearer ${status.SERVICE_ROLE_KEY}`, 'content-type': 'image/png' },
        body: Buffer.from(PNG, 'base64'),
    })
    assert.ok(upload.ok)
    psql(`update storage.objects set created_at = now() - interval '2 hours' where bucket_id = 'exchange-logos' and name = '${orphan}';`)

    assert.equal((await call({}, { fn: 'secret-friend-cleanup', headers: { 'x-cleanup-secret': 'wrong' } })).status, 401)
    assert.equal(countObjects(exchangeId), 1)

    // Same path as production: pg_cron's function reads Vault and calls through pg_net.
    assert.equal(psql("select schedule || ' ' || command from cron.job where jobname = 'secret-friend-cleanup';"), '23 * * * * select public.sf_invoke_cleanup()')
    const dropSecrets = "delete from vault.secrets where name in ('secret_friend_project_url', 'secret_friend_cleanup_secret');"
    psql(`${dropSecrets}
        select vault.create_secret('http://supabase_kong_${projectId}:8000', 'secret_friend_project_url');
        select vault.create_secret('${CLEANUP_SECRET}', 'secret_friend_cleanup_secret');`)
    try {
        const requestId = psql('select public.sf_invoke_cleanup();')
        let result = ''
        for (let i = 0; i < 60 && !result; i += 1) {
            await sleep(500)
            result = psql(`select status_code || ' ' || content from net._http_response where id = ${Number(requestId)};`)
        }
        assert.match(result, /^200 /)
    } finally {
        psql(dropSecrets)
    }

    assert.equal(psql(`select count(*) from public.sf_exchanges where id = '${exchangeId}';`), '0')
    assert.equal(psql(`select count(*) from public.sf_participants where exchange_id = '${exchangeId}';`), '0')
    assert.equal(psql(`select count(*) from public.sf_assignments where exchange_id = '${exchangeId}';`), '0')
    assert.equal(countObjects(exchangeId), 0)
    assert.equal(psql(`select count(*) from storage.objects where bucket_id = 'exchange-logos' and name = '${orphan}';`), '0')
    assert.equal((await fetch(logoUrl)).ok, false)
    assert.equal((await call({ action: 'admin', adminToken })).body.error.code, 'invalid_link')
})

check('function logs contain no passwords or tokens', async () => {
    for (const secret of [...state.secrets, CLEANUP_SECRET, FAKE_ENV.LINK_ENCRYPTION_KEY]) {
        assert.ok(!state.logs().includes(secret))
    }
})

const workDir = mkdtempSync(join(tmpdir(), 'secret-friend-it-'))
const envFile = join(workDir, 'functions.conf')
writeFileSync(envFile, Object.entries(FAKE_ENV).map(([key, value]) => `${key}=${value}`).join('\n'), { mode: 0o600 })

let output = ''
const server = spawn('supabase', ['functions', 'serve', '--env-file', envFile], { cwd: root, detached: true })
server.stdout.on('data', (chunk) => { output += chunk })
server.stderr.on('data', (chunk) => { output += chunk })
state.logs = () => output

const waitForFunctions = async () => {
    for (let i = 0; i < 90; i += 1) {
        await sleep(1000)
        const ready = await call({ action: 'admin', adminToken: 'ready' }).catch(() => null)
        const cleanup = await call({}, { fn: 'secret-friend-cleanup' }).catch(() => null)
        if (ready?.status === 404 && cleanup?.status === 401) return
    }
    throw new Error(`Functions did not start:\n${output}`)
}

let failed = 0
try {
    await waitForFunctions()
    for (const { name, run } of checks) {
        try {
            await run()
            console.log(`ok    ${name}`)
        } catch (error) {
            failed += 1
            console.log(`FAIL  ${name}\n${error.stack}`)
        }
    }
    console.log(`\n${checks.length - failed}/${checks.length} integration checks passed`)
    if (failed) console.log(`\nFunction output:\n${output.slice(-4000)}`)
} finally {
    try {
        process.kill(-server.pid, 'SIGINT')
    } catch {
        // Already gone.
    }
    rmSync(workDir, { recursive: true, force: true })
}
process.exit(failed ? 1 : 0)
