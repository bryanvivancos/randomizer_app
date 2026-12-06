-- Hourly removal of expired exchanges through the `secret-friend-cleanup` function.
-- Requires two Vault secrets, created per environment and never versioned:
--   secret_friend_project_url     for example https://<project-ref>.supabase.co
--   secret_friend_cleanup_secret  same value as the CLEANUP_SECRET function secret

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create function public.sf_invoke_cleanup() returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
    v_url text;
    v_secret text;
begin
    select s.decrypted_secret into v_url from vault.decrypted_secrets s where s.name = 'secret_friend_project_url';
    select s.decrypted_secret into v_secret from vault.decrypted_secrets s where s.name = 'secret_friend_cleanup_secret';

    if v_url is null or v_secret is null then
        raise warning 'Secret Friend cleanup skipped: Vault secrets are missing';
        return null;
    end if;

    return net.http_post(
        url := rtrim(v_url, '/') || '/functions/v1/secret-friend-cleanup',
        body := '{}'::jsonb,
        headers := jsonb_build_object('content-type', 'application/json', 'x-cleanup-secret', v_secret),
        timeout_milliseconds := 30000
    );
end;
$$;

revoke execute on function public.sf_invoke_cleanup() from public, anon, authenticated, service_role;

select cron.schedule('secret-friend-cleanup', '23 * * * *', 'select public.sf_invoke_cleanup()');
