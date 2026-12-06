-- Secret Friend: minimal data model.
-- Row level security is enabled without policies and no role has table privileges.
-- The Edge Functions, using service_role, can only call the functions below.

create table public.sf_exchanges (
    id uuid primary key,
    request_key_hash text not null unique,
    request_fingerprint text not null,
    admin_token_hash text not null unique,
    admin_token_cipher text not null,
    name text not null check (char_length(name) between 1 and 160),
    organizer_name text not null check (char_length(organizer_name) between 1 and 120),
    event_date date not null,
    budget numeric(12, 2) not null check (budget > 0),
    currency text not null check (currency ~ '^[A-Z]{3}$'),
    group_name text not null default '',
    message text not null default '',
    password_hash text not null,
    logo_path text unique,
    created_at timestamptz not null default now(),
    expires_at timestamptz not null
);

create index sf_exchanges_expires_at_idx on public.sf_exchanges (expires_at);

create table public.sf_participants (
    id uuid primary key,
    exchange_id uuid not null references public.sf_exchanges (id) on delete cascade,
    position smallint not null check (position between 0 and 99),
    label text not null,
    link_token_hash text not null unique,
    link_token_cipher text not null,
    revealed_at timestamptz,
    unique (exchange_id, position),
    unique (exchange_id, id)
);

-- One row per giver, one per receiver, never the same person, always inside one exchange.
create table public.sf_assignments (
    exchange_id uuid not null,
    giver_id uuid primary key,
    receiver_id uuid not null unique,
    check (giver_id <> receiver_id),
    foreign key (exchange_id, giver_id) references public.sf_participants (exchange_id, id) on delete cascade,
    foreign key (exchange_id, receiver_id) references public.sf_participants (exchange_id, id) on delete cascade
);

create index sf_assignments_exchange_id_idx on public.sf_assignments (exchange_id);

create table public.sf_creation_events (
    id bigint generated always as identity primary key,
    ip_hash text not null,
    request_key_hash text not null,
    uses smallint not null default 1,
    created_at timestamptz not null
);

create index sf_creation_events_ip_idx on public.sf_creation_events (ip_hash, created_at);

create table public.sf_password_attempts (
    id bigint generated always as identity primary key,
    link_token_hash text not null,
    ip_hash text not null,
    created_at timestamptz not null
);

create index sf_password_attempts_pair_idx on public.sf_password_attempts (link_token_hash, ip_hash, created_at);

alter table public.sf_exchanges enable row level security;
alter table public.sf_participants enable row level security;
alter table public.sf_assignments enable row level security;
alter table public.sf_creation_events enable row level security;
alter table public.sf_password_attempts enable row level security;

revoke all on table
    public.sf_exchanges,
    public.sf_participants,
    public.sf_assignments,
    public.sf_creation_events,
    public.sf_password_attempts
from public, anon, authenticated, service_role;

revoke all on sequence
    public.sf_creation_events_id_seq,
    public.sf_password_attempts_id_seq
from public, anon, authenticated, service_role;

-- Assignments are immutable. They only disappear together with their exchange.
create function public.sf_protect_assignments() returns trigger
language plpgsql set search_path = ''
as $$
begin
    if tg_op = 'DELETE' then
        if not exists (select 1 from public.sf_exchanges e where e.id = old.exchange_id) then
            return old;
        end if;
    end if;
    raise exception 'assignments are immutable' using errcode = '23001';
end;
$$;

create trigger sf_assignments_immutable
before update or delete on public.sf_assignments
for each row execute function public.sf_protect_assignments();

create trigger sf_assignments_no_truncate
before truncate on public.sf_assignments
for each statement execute function public.sf_protect_assignments();

create function public.sf_find_creation(p_request_key_hash text) returns jsonb
language sql stable security definer set search_path = ''
as $$
    select jsonb_build_object(
        'fingerprint', e.request_fingerprint,
        'adminTokenHash', e.admin_token_hash,
        'adminTokenCipher', e.admin_token_cipher,
        'logoPath', e.logo_path
    )
    from public.sf_exchanges e
    where e.request_key_hash = p_request_key_hash;
$$;

-- 5 creations per hour and 20 per day for each address. Retries of the same
-- request key share one slot (up to 10 times), so parallel retries are not blocked.
create function public.sf_reserve_creation(p_ip_hash text, p_request_key_hash text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    v_now timestamptz;
    v_oldest timestamptz;
    v_event bigint;
    v_limit record;
begin
    perform pg_advisory_xact_lock(hashtextextended('sf_creation:' || p_ip_hash, 0));
    v_now := clock_timestamp();

    select c.id into v_event
    from public.sf_creation_events c
    where c.ip_hash = p_ip_hash and c.request_key_hash = p_request_key_hash
        and c.uses < 10 and c.created_at > v_now - interval '24 hours'
    limit 1;

    if v_event is not null then
        update public.sf_creation_events set uses = uses + 1 where id = v_event;
        return jsonb_build_object('allowed', true);
    end if;

    for v_limit in select * from (values (interval '1 hour', 5), (interval '24 hours', 20)) as l (span, quota) loop
        select c.created_at into v_oldest
        from public.sf_creation_events c
        where c.ip_hash = p_ip_hash and c.created_at > v_now - v_limit.span
        order by c.created_at desc
        offset v_limit.quota - 1 limit 1;

        if found then
            return jsonb_build_object(
                'allowed', false,
                'retryAfterSeconds', greatest(1, ceil(extract(epoch from v_oldest + v_limit.span - v_now))::int)
            );
        end if;
    end loop;

    insert into public.sf_creation_events (ip_hash, request_key_hash, created_at)
    values (p_ip_hash, p_request_key_hash, v_now);
    return jsonb_build_object('allowed', true);
end;
$$;

-- Stores the exchange, its participants and the draw in one transaction. A request
-- key that already exists, even from a concurrent transaction, changes nothing.
create function public.sf_create_exchange(
    p_request_key_hash text,
    p_fingerprint text,
    p_exchange jsonb,
    p_participants jsonb,
    p_assignments jsonb
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    v_id uuid;
    v_count int := jsonb_array_length(p_participants);
begin
    if v_count < 3 or v_count > 100 or jsonb_array_length(p_assignments) <> v_count then
        raise exception 'incomplete draw' using errcode = '22023';
    end if;

    insert into public.sf_exchanges (
        id, request_key_hash, request_fingerprint, admin_token_hash, admin_token_cipher,
        name, organizer_name, event_date, budget, currency, group_name, message,
        password_hash, logo_path, expires_at
    ) values (
        (p_exchange ->> 'id')::uuid, p_request_key_hash, p_fingerprint,
        p_exchange ->> 'adminTokenHash', p_exchange ->> 'adminTokenCipher',
        p_exchange ->> 'name', p_exchange ->> 'organizerName', (p_exchange ->> 'eventDate')::date,
        (p_exchange ->> 'budget')::numeric, p_exchange ->> 'currency',
        p_exchange ->> 'groupName', p_exchange ->> 'message',
        p_exchange ->> 'passwordHash', p_exchange ->> 'logoPath', (p_exchange ->> 'expiresAt')::timestamptz
    )
    on conflict (request_key_hash) do nothing
    returning id into v_id;

    if v_id is null then
        return jsonb_build_object('created', false, 'existing', public.sf_find_creation(p_request_key_hash));
    end if;

    insert into public.sf_participants (id, exchange_id, position, label, link_token_hash, link_token_cipher)
    select p.id, v_id, p.position, p.label, p."linkTokenHash", p."linkTokenCipher"
    from jsonb_to_recordset(p_participants)
        as p (id uuid, position smallint, label text, "linkTokenHash" text, "linkTokenCipher" text);

    -- The table constraints turn "as many rows as participants" into a derangement.
    insert into public.sf_assignments (exchange_id, giver_id, receiver_id)
    select v_id, a."giverId", a."receiverId"
    from jsonb_to_recordset(p_assignments) as a ("giverId" uuid, "receiverId" uuid);

    return jsonb_build_object('created', true);
end;
$$;

-- Organizer panel. Assignments are never part of the result.
create function public.sf_get_admin(p_admin_token_hash text) returns jsonb
language sql stable security definer set search_path = ''
as $$
    select jsonb_build_object(
        'name', e.name,
        'organizerName', e.organizer_name,
        'eventDate', e.event_date,
        'budget', e.budget,
        'currency', e.currency,
        'groupName', e.group_name,
        'message', e.message,
        'logoPath', e.logo_path,
        'expiresAt', e.expires_at,
        'participants', (
            select jsonb_agg(jsonb_build_object(
                'id', p.id,
                'label', p.label,
                'revealedAt', p.revealed_at,
                'linkTokenHash', p.link_token_hash,
                'linkTokenCipher', p.link_token_cipher
            ) order by p.position)
            from public.sf_participants p
            where p.exchange_id = e.id
        )
    )
    from public.sf_exchanges e
    where e.admin_token_hash = p_admin_token_hash;
$$;

create function public.sf_get_participant(p_link_token_hash text) returns jsonb
language sql stable security definer set search_path = ''
as $$
    select jsonb_build_object(
        'name', e.name,
        'eventDate', e.event_date,
        'budget', e.budget,
        'currency', e.currency,
        'groupName', e.group_name,
        'message', e.message,
        'logoPath', e.logo_path,
        'expiresAt', e.expires_at,
        'passwordHash', e.password_hash,
        'label', p.label
    )
    from public.sf_participants p
    join public.sf_exchanges e on e.id = p.exchange_id
    where p.link_token_hash = p_link_token_hash;
$$;

-- 5 attempts per 15 minutes for each link and address. The slot is taken before
-- the password is verified and released when it turns out to be correct.
create function public.sf_reserve_password_attempt(p_link_token_hash text, p_ip_hash text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    v_now timestamptz;
    v_count int;
    v_oldest timestamptz;
    v_id bigint;
begin
    perform pg_advisory_xact_lock(hashtextextended('sf_attempt:' || p_link_token_hash || ':' || p_ip_hash, 0));
    v_now := clock_timestamp();

    select count(*), min(a.created_at) into v_count, v_oldest
    from public.sf_password_attempts a
    where a.link_token_hash = p_link_token_hash and a.ip_hash = p_ip_hash
        and a.created_at > v_now - interval '15 minutes';

    if v_count >= 5 then
        return jsonb_build_object(
            'allowed', false,
            'retryAfterSeconds', greatest(1, ceil(extract(epoch from v_oldest + interval '15 minutes' - v_now))::int)
        );
    end if;

    insert into public.sf_password_attempts (link_token_hash, ip_hash, created_at)
    values (p_link_token_hash, p_ip_hash, v_now)
    returning id into v_id;

    return jsonb_build_object('allowed', true, 'attemptId', v_id, 'remaining', 4 - v_count);
end;
$$;

create function public.sf_release_password_attempt(p_attempt_id bigint) returns void
language sql security definer set search_path = ''
as $$
    delete from public.sf_password_attempts where id = p_attempt_id;
$$;

-- Returns only the caller's own assignment and keeps the first reveal time.
create function public.sf_reveal(p_link_token_hash text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    v_participant uuid;
    v_label text;
begin
    update public.sf_participants p
    set revealed_at = coalesce(p.revealed_at, clock_timestamp())
    from public.sf_exchanges e
    where p.link_token_hash = p_link_token_hash and e.id = p.exchange_id and e.expires_at > now()
    returning p.id into v_participant;

    if v_participant is null then
        return null;
    end if;

    select r.label into strict v_label
    from public.sf_assignments a
    join public.sf_participants r on r.id = a.receiver_id
    where a.giver_id = v_participant;

    return jsonb_build_object('label', v_label);
end;
$$;

create function public.sf_list_expired(p_limit int) returns jsonb
language sql stable security definer set search_path = ''
as $$
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'logoPath', x.logo_path)), '[]'::jsonb)
    from (
        select e.id, e.logo_path
        from public.sf_exchanges e
        where e.expires_at <= now()
        order by e.expires_at
        limit p_limit
    ) x;
$$;

create function public.sf_delete_expired(p_ids uuid[]) returns int
language sql security definer set search_path = ''
as $$
    with removed as (
        delete from public.sf_exchanges e
        where e.id = any (p_ids) and e.expires_at <= now()
        returning 1
    )
    select count(*)::int from removed;
$$;

-- Objects older than an hour that no exchange references. Read only: they are
-- removed through the Storage API, which also deletes the underlying files.
create function public.sf_list_orphan_logos(p_limit int) returns jsonb
language sql stable security definer set search_path = ''
as $$
    select coalesce(jsonb_agg(x.name), '[]'::jsonb)
    from (
        select o.name
        from storage.objects o
        where o.bucket_id = 'exchange-logos'
            and o.created_at < now() - interval '1 hour'
            and not exists (select 1 from public.sf_exchanges e where e.logo_path = o.name)
        limit p_limit
    ) x;
$$;

create function public.sf_purge_rate_limits() returns void
language sql security definer set search_path = ''
as $$
    delete from public.sf_creation_events where created_at < now() - interval '24 hours';
    delete from public.sf_password_attempts where created_at < now() - interval '15 minutes';
$$;

revoke execute on function public.sf_protect_assignments() from public, anon, authenticated, service_role;

revoke execute on function
    public.sf_find_creation(text),
    public.sf_reserve_creation(text, text),
    public.sf_create_exchange(text, text, jsonb, jsonb, jsonb),
    public.sf_get_admin(text),
    public.sf_get_participant(text),
    public.sf_reserve_password_attempt(text, text),
    public.sf_release_password_attempt(bigint),
    public.sf_reveal(text),
    public.sf_list_expired(int),
    public.sf_delete_expired(uuid[]),
    public.sf_list_orphan_logos(int),
    public.sf_purge_rate_limits()
from public, anon, authenticated;

grant execute on function
    public.sf_find_creation(text),
    public.sf_reserve_creation(text, text),
    public.sf_create_exchange(text, text, jsonb, jsonb, jsonb),
    public.sf_get_admin(text),
    public.sf_get_participant(text),
    public.sf_reserve_password_attempt(text, text),
    public.sf_release_password_attempt(bigint),
    public.sf_reveal(text),
    public.sf_list_expired(int),
    public.sf_delete_expired(uuid[]),
    public.sf_list_orphan_logos(int),
    public.sf_purge_rate_limits()
to service_role;

-- Private bucket: no storage policies, reads only through short lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exchange-logos', 'exchange-logos', false, 524288, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
