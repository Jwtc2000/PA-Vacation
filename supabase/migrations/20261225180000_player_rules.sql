-- The player rules on the server's side (public/terms.html): warnings, chat and voice mutes, closures that end by themselves, reports that are
-- held for a case, a record of what the owner decided, which rules an account agreed to, and forgetting accounts that nobody uses.

alter table public.pa_accounts add column rules text, add column rules_at timestamptz;   -- the date of the rules they agreed to, and when they did
alter table public.pa_closed add column till timestamptz;                                -- empty: until the owner opens it again
alter table public.pa_reports add column hold_till timestamptz;                          -- kept at least until then
-- One warning not yet read, and one mute, for each player.
create table public.pa_marks (key text not null, kind text not null check (kind in ('warn', 'mute')), why text not null, at timestamptz not null default now(), till timestamptz, primary key (key, kind));
-- No counting column: a backup of one holds a command, and hosting/restore.sh takes nothing but rows.
create table public.pa_log (id uuid primary key default gen_random_uuid(), at timestamptz not null default clock_timestamp(), key text, op text not null, why text, report text, till timestamptz);
create index on public.pa_log (key);
create index on public.pa_log (at);
alter table public.pa_marks enable row level security;
alter table public.pa_log enable row level security;

create function public.pa_time(p_ms bigint) returns timestamptz language sql immutable set search_path = '' as $$ select to_timestamp(p_ms / 1000.0) $$;

create or replace function public.pa_closed_of(p_key text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('why', why, 'at', public.pa_ms(at), 'till', public.pa_ms(till))) from public.pa_closed where key = p_key and (till is null or till > now()) $$;
create or replace function public.pa_enter(p_id uuid) returns jsonb language plpgsql set search_path = '' as $$
declare a timestamptz; r text; begin
  insert into public.pa_accounts (id) values (p_id) on conflict (id) do update set seen_at = now() returning adult_at, rules into a, r;
  -- a change at Supabase must not keep anybody from signing in, so when this fails it only says so in the database's log
  begin perform public.pa_plain(p_id); exception when others then raise warning 'pa_plain: %', sqlerrm; end;
  return jsonb_build_object('adult', a is not null, 'rules', r, 'closed', public.pa_closed_of('u:' || p_id));
end $$;
create function public.pa_agree(p_id uuid, p_rules text) returns void language sql set search_path = '' as $$
  update public.pa_accounts set rules = p_rules, rules_at = now() where id = p_id and rules is distinct from p_rules $$;

create function public.pa_mark(p_key text, p_kind text, p_why text, p_till bigint) returns void language sql set search_path = '' as $$
  insert into public.pa_marks (key, kind, why, till) values (p_key, p_kind, p_why, public.pa_time(p_till)) on conflict (key, kind) do update set why = excluded.why, till = excluded.till, at = now() $$;
create function public.pa_unmark(p_key text, p_kind text) returns void language sql set search_path = '' as $$ delete from public.pa_marks where key = p_key and kind = p_kind $$;
create function public.pa_marks_of(p_key text) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(kind, jsonb_strip_nulls(jsonb_build_object('why', why, 'at', public.pa_ms(at), 'till', public.pa_ms(till)))), '{}') from public.pa_marks where key = p_key and (till is null or till > now()) $$;

create function public.pa_note(p_key text, p_op text, p_why text, p_report text, p_till bigint) returns void language sql set search_path = '' as $$
  insert into public.pa_log (key, op, why, report, till) values (p_key, p_op, p_why, p_report, public.pa_time(p_till)) $$;
-- The newest decisions, newest last: about one player, or about everybody.
create function public.pa_log_of(p_key text) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('at', public.pa_ms(at), 'who', key, 'op', op, 'why', why, 'report', report, 'till', public.pa_ms(till))) order by at), '[]')
    from (select * from public.pa_log where p_key is null or key = p_key order by at desc limit 100) l $$;

-- A closure can end by itself now. The old one is replaced, or the server's call would fit both.
drop function public.pa_close(text, text);
create function public.pa_close(p_key text, p_why text, p_till bigint default null) returns void language plpgsql set search_path = '' as $$
begin
  insert into public.pa_closed (key, why, till) values (p_key, p_why, public.pa_time(p_till)) on conflict (key) do update set why = excluded.why, till = excluded.till, at = now();
  if p_why = 'underage' then
    delete from public.pa_friends where key = p_key or other = p_key;
    delete from public.pa_blocks where key = p_key or other = p_key;
    delete from public.pa_saves where 'u:' || id = p_key;
    delete from public.pa_books where key = p_key;
    delete from public.pa_marks where key = p_key;
  end if;
end $$;

-- Reports: every one there is for the owner's list, or one of them, with its hold. A held report stays when its 90 days are over.
create or replace function public.pa_reports_open() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(body order by at), '[]') from (select body || jsonb_strip_nulls(jsonb_build_object('hold', public.pa_ms(hold_till))) as body, at from public.pa_reports where outcome is null order by at limit 200) r $$;
create function public.pa_report_of(p_id text) returns jsonb language sql stable set search_path = '' as $$
  select body || jsonb_strip_nulls(jsonb_build_object('hold', public.pa_ms(hold_till), 'outcome', outcome)) from public.pa_reports where id = p_id $$;
create function public.pa_hold(p_id text, p_till bigint) returns void language sql set search_path = '' as $$ update public.pa_reports set hold_till = public.pa_time(p_till) where id = p_id $$;

-- Deleting an account no longer takes the reports it made about others: only the name of who made them goes. A held report stays whole.
create or replace function public.pa_forget(p_id uuid) returns void language plpgsql set search_path = '' as $$
declare k text := 'u:' || p_id; begin
  delete from public.pa_friends where key = k or other = k;
  delete from public.pa_blocks where key = k or other = k;
  update public.pa_reports set by_key = 'gone', body = jsonb_set(body, '{by}', '"gone"') where by_key = k and (hold_till is null or hold_till < now());
  delete from public.pa_books where key = k;
  delete from public.pa_marks where key = k;
  delete from public.pa_accounts where id = p_id;
end $$;

-- Called every five minutes, which makes it the place to forget things. The privacy page names these times.
create or replace function public.pa_closed_since(p_seconds int) returns jsonb language sql volatile set search_path = '' as $$
  delete from public.pa_reports where at < now() - interval '90 days' and (hold_till is null or hold_till < now());
  update public.pa_reports set by_key = 'gone', body = jsonb_set(body, '{by}', '"gone"') where hold_till < now() and by_key like 'u:%' and not exists (select 1 from public.pa_accounts where 'u:' || id = by_key);
  delete from public.pa_marks where till < now();
  delete from public.pa_closed where till < now();
  delete from public.pa_log where at < now() - interval '730 days';
  -- Closed for good a year ago: the closure and the sign-in stay, or its owner could simply come back. What they played goes.
  delete from public.pa_saves s using public.pa_closed c where c.key = 'u:' || s.id and c.till is null and c.at < now() - interval '365 days';
  delete from public.pa_books b using public.pa_closed c where c.key = b.key and c.till is null and c.at < now() - interval '365 days';
  delete from public.pa_friends f using public.pa_closed c where (c.key = f.key or c.key = f.other) and c.till is null and c.at < now() - interval '365 days';
  delete from public.pa_blocks b using public.pa_closed c where c.key = b.key and c.till is null and c.at < now() - interval '365 days';
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('key', key, 'why', why, 'till', public.pa_ms(till)))), '[]') from public.pa_closed where at > now() - make_interval(secs => p_seconds) $$;
-- Accounts nobody has used for 24 months. The server deletes them with their sign-in, a few at a time. Closed ones are not in this list.
create function public.pa_unused() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(id), '[]') from (select id from public.pa_accounts a where seen_at < now() - interval '730 days' and not exists (select 1 from public.pa_closed where key = 'u:' || a.id) order by seen_at limit 20) q $$;

-- Google and Discord send a name and a picture with every sign-in, and Supabase keeps them. The game uses neither, so they go. The email address stays,
-- to answer people who write. It runs with its owner's rights, because the server's own role may not change the sign-in tables.
create function public.pa_plain(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare extra text[] := array['name', 'full_name', 'given_name', 'family_name', 'user_name', 'preferred_username', 'nickname', 'avatar_url', 'picture', 'custom_claims']; begin
  update auth.users set raw_user_meta_data = raw_user_meta_data - extra where id = p_id and raw_user_meta_data ?| extra;
  update auth.identities set identity_data = identity_data - extra where user_id = p_id and identity_data ?| extra;
end $$;

do $$ declare o record; begin
  for o in select format('table public.%I', relname) as t from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname in ('pa_marks', 'pa_log') loop
    execute 'revoke all on ' || o.t || ' from public, anon, authenticated'; execute 'grant all on ' || o.t || ' to service_role'; end loop;
  for o in select 'function ' || oid::regprocedure as t from pg_proc where pronamespace = 'public'::regnamespace and proname like 'pa\_%' loop
    execute 'revoke all on ' || o.t || ' from public, anon, authenticated'; execute 'grant execute on ' || o.t || ' to service_role'; end loop;
end $$;
