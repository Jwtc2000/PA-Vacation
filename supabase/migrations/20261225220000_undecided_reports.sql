-- Deleting an account does not end a report that nobody has decided yet. Until now the same person could sign in again a minute later as somebody new.
-- The report now keeps a code made from the account they signed in with (at Google, Discord and so on). When that account comes back, the report and what was decided about it are theirs again.
-- The codes are made with a key that only the game server has, go when the report is dismissed, and go 90 days after the report at the latest. A report for being under 18 never gets one.

alter table public.pa_reports add column codes jsonb;
create index on public.pa_reports using gin (codes) where codes is not null;

-- Which accounts somebody signs in with: [["google", "1234"]]. With its owner's rights, because the server's own role may not read the sign-in tables.
create function public.pa_ids(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin return (select coalesce(jsonb_agg(jsonb_build_array(provider, provider_id)), '[]') from auth.identities where user_id = p_id and provider not in ('email', 'phone') and provider_id <> ''); end $$;
-- The reports such a code may go with. None at all for somebody who may be under 18.
create function public.pa_undecided(p_id uuid) returns setof text language sql stable set search_path = '' as $$
  select id from public.pa_reports where who_key = 'u:' || p_id and outcome is null and at > now() - interval '90 days' and not exists (select from public.pa_reports where who_key = 'u:' || p_id and body ->> 'why' = 'underage' and outcome is distinct from 'dismissed') $$;
-- What the server makes the codes from, just before an account is deleted. Empty for nearly everybody.
create function public.pa_leaving(p_id uuid) returns jsonb language plpgsql stable set search_path = '' as $$
begin return case when exists (select from public.pa_undecided(p_id)) then public.pa_ids(p_id) else '[]' end; end $$;
create function public.pa_leave(p_id uuid, p_codes jsonb) returns void language sql set search_path = '' as $$
  update public.pa_reports set codes = p_codes where id in (select public.pa_undecided(p_id)) and jsonb_array_length(p_codes) > 0 $$;

-- Somebody signed in with an account that a code stands for: their reports, and a closure, mute or warning decided meanwhile, move to the account they have now, and the codes go. Says whether that account is closed.
create function public.pa_back(p_id uuid, p_codes jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare k text := 'u:' || p_id; ids text[]; was text[]; begin
  select array_agg(id), array_agg(distinct who_key) into ids, was from public.pa_reports where codes ?| array(select jsonb_array_elements_text(p_codes)) and at > now() - interval '90 days';
  if ids is not null then
    insert into public.pa_closed (key, why, at, till, shut) select k, why, at, till, shut from public.pa_closed where key = any (was) and key <> k and (till is null or till > now()) order by till desc nulls first limit 1 on conflict (key) do nothing;
    delete from public.pa_closed where key = any (was) and key <> k;
    insert into public.pa_marks (key, kind, why, at, till) select distinct on (kind) k, kind, why, at, till from public.pa_marks where key = any (was) and key <> k order by kind, till desc nulls first on conflict (key, kind) do nothing;
    delete from public.pa_marks where key = any (was) and key <> k;
    update public.pa_log set key = k where key = any (was) and report = any (ids);
    update public.pa_reports set who_key = k, body = jsonb_set(body, '{who}', to_jsonb(k)), codes = null where id = any (ids);
  end if;
  return public.pa_closed_of(k);
end $$;

-- As before, and while any code is kept it also says which accounts this player signs in with, for the server to compare.
create or replace function public.pa_enter(p_id uuid) returns jsonb language plpgsql set search_path = '' as $$
declare a timestamptz; r text; c timestamptz; i jsonb; begin
  insert into public.pa_accounts (id) values (p_id) on conflict (id) do update set seen_at = now() returning adult_at, rules, created_at into a, r, c;
  -- a change at Supabase must not keep anybody from signing in, so when this fails it only says so in the database's log
  begin perform public.pa_plain(p_id); exception when others then raise warning 'pa_plain: %', sqlerrm; end;
  begin if exists (select from public.pa_reports where codes is not null) then i := public.pa_ids(p_id); end if; exception when others then raise warning 'pa_ids: %', sqlerrm; end;
  return jsonb_strip_nulls(jsonb_build_object('ids', i)) || jsonb_build_object('adult', a is not null, 'rules', r, 'since', public.pa_ms(c), 'closed', public.pa_closed_of('u:' || p_id));
end $$;

-- Nothing wrong after all, or the player may be under 18: the code goes at once. After any other decision it stays for the rest of the 90 days, or deleting the account would undo the decision.
create or replace function public.pa_settle(p_id text, p_outcome text) returns void language sql set search_path = '' as $$
  update public.pa_reports set outcome = p_outcome, settled_at = now(), codes = case when p_outcome not in ('dismissed', 'reopened') and p_outcome not like '%underage' then codes end where id = p_id $$;
create function public.pa_young() returns trigger language plpgsql set search_path = '' as $$ begin if new.why in ('underage', 'check') then update public.pa_reports set codes = null where who_key = new.key and codes is not null; end if; return null; end $$;
create trigger pa_young after insert or update on public.pa_closed for each row execute function public.pa_young();

-- Called every five minutes. A report on hold stays longer than 90 days, but its code does not. A warning for somebody who never came back goes too.
create or replace function public.pa_shut_tidy() returns void language sql set search_path = '' as $$
  update public.pa_closed set shut = null where (shut ->> 'till')::bigint <= public.pa_ms(now());
  update public.pa_reports set codes = null where codes is not null and at < now() - interval '90 days';
  delete from public.pa_marks m where key like 'u:%' and not exists (select from public.pa_accounts where 'u:' || id = m.key) and not exists (select from public.pa_reports where who_key = m.key and codes is not null) $$;

do $$ declare o record; begin
  for o in select 'function ' || oid::regprocedure as t from pg_proc where pronamespace = 'public'::regnamespace and proname like 'pa\_%' loop
    execute 'revoke all on ' || o.t || ' from public, anon, authenticated'; execute 'grant execute on ' || o.t || ' to service_role'; end loop;
end $$;
