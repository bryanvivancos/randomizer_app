-- Password attempts: besides 5 failures per 15 minutes for each link and address,
-- cap the failures of each link across all addresses at 20 per hour. This bounds
-- guessing by someone who holds a link and rotates addresses. The slot is still taken
-- before the password is verified and released when it turns out to be correct.
create or replace function public.sf_reserve_password_attempt(p_link_token_hash text, p_ip_hash text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
    v_now timestamptz;
    v_link_count int;
    v_link_oldest timestamptz;
    v_pair_count int;
    v_pair_oldest timestamptz;
    v_clear timestamptz;
    v_id bigint;
begin
    -- One lock per link serializes every attempt on it, so the counts below are exact.
    perform pg_advisory_xact_lock(hashtextextended('sf_attempt:' || p_link_token_hash, 0));
    v_now := clock_timestamp();

    select count(*), min(a.created_at),
           count(*) filter (where a.ip_hash = p_ip_hash and a.created_at > v_now - interval '15 minutes'),
           min(a.created_at) filter (where a.ip_hash = p_ip_hash and a.created_at > v_now - interval '15 minutes')
    into v_link_count, v_link_oldest, v_pair_count, v_pair_oldest
    from public.sf_password_attempts a
    where a.link_token_hash = p_link_token_hash
        and a.created_at > v_now - interval '1 hour';

    if v_pair_count >= 5 then
        v_clear := v_pair_oldest + interval '15 minutes';
    end if;
    if v_link_count >= 20 then
        v_clear := greatest(coalesce(v_clear, '-infinity'::timestamptz), v_link_oldest + interval '1 hour');
    end if;
    if v_clear is not null then
        return jsonb_build_object('allowed', false, 'retryAfterSeconds', greatest(1, ceil(extract(epoch from v_clear - v_now))::int));
    end if;

    insert into public.sf_password_attempts (link_token_hash, ip_hash, created_at)
    values (p_link_token_hash, p_ip_hash, v_now)
    returning id into v_id;

    return jsonb_build_object('allowed', true, 'attemptId', v_id, 'remaining', least(4 - v_pair_count, 19 - v_link_count));
end;
$$;

-- The link-wide window is one hour, so attempts must be kept that long.
create or replace function public.sf_purge_rate_limits() returns void
language sql security definer set search_path = ''
as $$
    delete from public.sf_creation_events where created_at < now() - interval '24 hours';
    delete from public.sf_password_attempts where created_at < now() - interval '1 hour';
$$;

revoke execute on function public.sf_reserve_password_attempt(text, text), public.sf_purge_rate_limits() from public, anon, authenticated;
grant execute on function public.sf_reserve_password_attempt(text, text), public.sf_purge_rate_limits() to service_role;
