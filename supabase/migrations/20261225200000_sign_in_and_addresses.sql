-- More companies can sign players in, and new accounts can be shut out for a while at the address of a banned player.

-- Each company sends something else with a sign-in: names, pictures, links, a language, some even a birthday. Until now the game took out what it knew of.
-- Now everything goes but what finds the account again and the email address, so a new company cannot leave something behind that nobody thought of.
create or replace function public.pa_plain(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare keep text[] := array['iss', 'sub', 'provider_id', 'email', 'email_verified', 'phone_verified']; begin
  update auth.users set raw_user_meta_data = raw_user_meta_data - (select array_agg(k) from jsonb_object_keys(raw_user_meta_data) k where k <> all (keep))
    where id = p_id and jsonb_typeof(raw_user_meta_data) = 'object' and exists (select from jsonb_object_keys(raw_user_meta_data) k where k <> all (keep));
  update auth.identities set identity_data = identity_data - (select array_agg(k) from jsonb_object_keys(identity_data) k where k <> all (keep))
    where user_id = p_id and jsonb_typeof(identity_data) = 'object' and exists (select from jsonb_object_keys(identity_data) k where k <> all (keep));
end $$;

-- When an account was made, so that a banned player's address keeps out only accounts made after the ban.
create or replace function public.pa_enter(p_id uuid) returns jsonb language plpgsql set search_path = '' as $$
declare a timestamptz; r text; c timestamptz; begin
  insert into public.pa_accounts (id) values (p_id) on conflict (id) do update set seen_at = now() returning adult_at, rules, created_at into a, r, c;
  -- a change at Supabase must not keep anybody from signing in, so when this fails it only says so in the database's log
  begin perform public.pa_plain(p_id); exception when others then raise warning 'pa_plain: %', sqlerrm; end;
  return jsonb_build_object('adult', a is not null, 'rules', r, 'since', public.pa_ms(c), 'closed', public.pa_closed_of('u:' || p_id));
end $$;

-- { till, codes }: kept with the closure, so it cannot outlast it. The codes are made from addresses with a key that only the game server has (server/social.js). Empty for nearly everybody.
alter table public.pa_closed add column shut jsonb;
create index on public.pa_closed using gin ((shut -> 'codes'));
create or replace function public.pa_closed_of(p_key text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('why', why, 'at', public.pa_ms(at), 'till', public.pa_ms(till), 'shut', case when (shut ->> 'till')::bigint > public.pa_ms(now()) then shut end)) from public.pa_closed where key = p_key and (till is null or till > now()) $$;
create function public.pa_shut_for(p_key text, p_till bigint) returns void language sql set search_path = '' as $$
  update public.pa_closed set shut = case when p_till > 0 then jsonb_build_object('till', p_till, 'codes', coalesce(shut -> 'codes', '[]')) end where key = p_key and why not in ('underage', 'check') $$;
create function public.pa_shut_at(p_key text, p_code text) returns void language sql set search_path = '' as $$
  update public.pa_closed set shut = jsonb_set(shut, '{codes}', (case when jsonb_array_length(shut -> 'codes') >= 5 then (shut -> 'codes') - 0 else shut -> 'codes' end) || to_jsonb(p_code)) where key = p_key and shut is not null and not (shut -> 'codes') ? p_code $$;
create function public.pa_shut_of(p_code text) returns jsonb language sql stable set search_path = '' as $$
  select case when max(at) is not null then jsonb_build_object('at', public.pa_ms(max(at))) end from public.pa_closed where (shut -> 'codes') ? p_code and (shut ->> 'till')::bigint > public.pa_ms(now()) and (till is null or till > now()) $$;
create function public.pa_unshut(p_ref text) returns int language plpgsql set search_path = '' as $$
declare n int; begin update public.pa_closed set shut = null where exists (select from jsonb_array_elements_text(shut -> 'codes') c where starts_with(c, p_ref)); get diagnostics n = row_count; return n; end $$;
create function public.pa_shut_tidy() returns void language sql set search_path = '' as $$ update public.pa_closed set shut = null where (shut ->> 'till')::bigint <= public.pa_ms(now()) $$;

-- As before, but closing somebody anew starts without an address: above all when it turns out that they are under 18.
create function public.pa_shut_fresh() returns trigger language plpgsql set search_path = '' as $$ begin if new.at is distinct from old.at then new.shut := null; end if; return new; end $$;
create trigger pa_shut_fresh before update on public.pa_closed for each row execute function public.pa_shut_fresh();

do $$ declare o record; begin
  for o in select 'function ' || oid::regprocedure as t from pg_proc where pronamespace = 'public'::regnamespace and proname like 'pa\_%' loop
    execute 'revoke all on ' || o.t || ' from public, anon, authenticated'; execute 'grant execute on ' || o.t || ' to service_role'; end loop;
end $$;
