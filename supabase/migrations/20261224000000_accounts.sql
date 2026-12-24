-- PA-Vacation accounts: what the game server keeps about a signed-in player.
-- Only the game server reads or writes this, with the project's secret key, and only through the functions below.
-- Browsers hold the publishable key, which can sign people in and nothing else: row level security is on with no policies.
-- A key names a player: 'u:' and the account id, or 'b:' and a hash for a guest's browser.

create table public.pa_accounts (
  id uuid primary key references auth.users (id) on delete cascade,
  adult_at timestamptz,               -- when they said they are 18 or older; no birth date is ever kept
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create table public.pa_saves (
  id uuid not null references public.pa_accounts (id) on delete cascade,
  region text not null check (region ~ '^[a-z]{2,12}$'),
  data jsonb not null check (pg_column_size(data) < 400000),
  at bigint not null,                 -- the browser's savedAt, in ms
  primary key (id, region)
);
create table public.pa_friends (key text not null, other text not null, name text not null, at timestamptz not null default now(), primary key (key, other));
create table public.pa_blocks (key text not null, other text not null, name text not null, at timestamptz not null default now(), primary key (key, other));
create table public.pa_reports (id text primary key, at timestamptz not null default now(), by_key text not null, who_key text not null, body jsonb not null, outcome text, settled_at timestamptz);
create table public.pa_closed (key text primary key, why text not null, at timestamptz not null default now());
create index on public.pa_friends (other);
create index on public.pa_blocks (other);
create index on public.pa_reports (who_key);
create index on public.pa_closed (at);

alter table public.pa_accounts enable row level security;
alter table public.pa_saves enable row level security;
alter table public.pa_friends enable row level security;
alter table public.pa_blocks enable row level security;
alter table public.pa_reports enable row level security;
alter table public.pa_closed enable row level security;

create function public.pa_ms(t timestamptz) returns bigint language sql immutable set search_path = '' as $$ select (extract(epoch from t) * 1000)::bigint $$;

create function public.pa_closed_of(p_key text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('why', why, 'at', public.pa_ms(at)) from public.pa_closed where key = p_key $$;

-- A signed-in player arrived. Makes the account's row the first time.
create function public.pa_enter(p_id uuid) returns jsonb language plpgsql set search_path = '' as $$
declare a timestamptz; begin
  insert into public.pa_accounts (id) values (p_id) on conflict (id) do update set seen_at = now() returning adult_at into a;
  return jsonb_build_object('adult', a is not null, 'closed', public.pa_closed_of('u:' || p_id));
end $$;
create function public.pa_adult(p_id uuid) returns void language sql set search_path = '' as $$
  update public.pa_accounts set adult_at = now() where id = p_id and adult_at is null $$;

create function public.pa_save_get(p_id uuid, p_region text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('at', at, 'data', data) from public.pa_saves where id = p_id and region = p_region $$;
create function public.pa_save_put(p_id uuid, p_region text, p_data jsonb, p_at bigint) returns void language sql set search_path = '' as $$
  insert into public.pa_saves values (p_id, p_region, p_data, p_at) on conflict (id, region) do update set data = excluded.data, at = excluded.at $$;

-- Everything tied to an account except reports others made about it and a closure. The sign-in itself is deleted after this.
create function public.pa_forget(p_id uuid) returns void language plpgsql set search_path = '' as $$
declare k text := 'u:' || p_id; begin
  delete from public.pa_friends where key = k or other = k;
  delete from public.pa_blocks where key = k or other = k;
  delete from public.pa_reports where by_key = k;
  delete from public.pa_accounts where id = p_id;
end $$;

create function public.pa_friends_of(p_key text) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('key', other, 'name', name, 'at', public.pa_ms(at)) order by at), '[]') from public.pa_friends where key = p_key $$;
create function public.pa_befriend(p_a text, p_a_name text, p_b text, p_b_name text) returns void language sql set search_path = '' as $$
  insert into public.pa_friends (key, other, name) values (p_a, p_b, p_b_name), (p_b, p_a, p_a_name) on conflict (key, other) do update set name = excluded.name $$;
create function public.pa_unfriend(p_a text, p_b text) returns void language sql set search_path = '' as $$
  delete from public.pa_friends where (key = p_a and other = p_b) or (key = p_b and other = p_a) $$;

create function public.pa_blocks_of(p_key text) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('key', other, 'name', name, 'at', public.pa_ms(at)) order by at), '[]') from public.pa_blocks where key = p_key $$;
create function public.pa_block(p_key text, p_other text, p_name text) returns void language sql set search_path = '' as $$
  insert into public.pa_blocks (key, other, name) values (p_key, p_other, p_name) on conflict (key, other) do update set name = excluded.name $$;
create function public.pa_unblock(p_key text, p_other text) returns void language sql set search_path = '' as $$
  delete from public.pa_blocks where key = p_key and other = p_other $$;

create function public.pa_report(p_body jsonb) returns void language sql set search_path = '' as $$
  insert into public.pa_reports (id, by_key, who_key, body) values (p_body ->> 'id', p_body ->> 'by', p_body ->> 'who', p_body) on conflict (id) do nothing $$;
create function public.pa_reports_open() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(body order by at), '[]') from (select body, at from public.pa_reports where outcome is null order by at limit 200) r $$;
create function public.pa_settle(p_id text, p_outcome text) returns void language sql set search_path = '' as $$
  update public.pa_reports set outcome = p_outcome, settled_at = now() where id = p_id $$;

-- Closing an account. For someone found to be underage the progress and friend lists go too; only the closure and the report stay.
create function public.pa_close(p_key text, p_why text) returns void language plpgsql set search_path = '' as $$
begin
  insert into public.pa_closed (key, why) values (p_key, p_why) on conflict (key) do update set why = excluded.why, at = now();
  if p_why = 'underage' then
    delete from public.pa_friends where key = p_key or other = p_key;
    delete from public.pa_blocks where key = p_key or other = p_key;
    delete from public.pa_saves where 'u:' || id = p_key;
  end if;
end $$;
create function public.pa_reopen(p_key text) returns void language sql set search_path = '' as $$ delete from public.pa_closed where key = p_key $$;
-- Closures of the last minutes, so one made by hand in the Supabase dashboard also reaches players who are already in.
create function public.pa_closed_since(p_seconds int) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('key', key, 'why', why)), '[]') from public.pa_closed where at > now() - make_interval(secs => p_seconds) $$;

-- The secret key's role only. Supabase lets the browser roles call new functions unless told otherwise.
do $$ declare o record; begin
  for o in select format('table public.%I', relname) as t from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname like 'pa\_%' loop
    execute 'revoke all on ' || o.t || ' from public, anon, authenticated'; execute 'grant all on ' || o.t || ' to service_role'; end loop;
  for o in select 'function ' || oid::regprocedure as t from pg_proc where pronamespace = 'public'::regnamespace and proname like 'pa\_%' loop
    execute 'revoke all on ' || o.t || ' from public, anon, authenticated'; execute 'grant execute on ' || o.t || ' to service_role'; end loop;
end $$;
