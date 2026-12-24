-- PA-Vacation: the game server's own record of what each player online owns and has done (server/book.js). The same rules as the first migration:
-- only the server's secret key reaches it, and only through these functions. Keys are 'u:' and the account id, or 'b:' and a hash for a guest's browser.
create table public.pa_books (
  key text primary key,
  -- The account, for its records to go when it goes. Empty for a guest.
  id uuid generated always as (case when key like 'u:%' then substr(key, 3)::uuid end) stored references public.pa_accounts (id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 400000),
  at timestamptz not null default now()
);
alter table public.pa_books enable row level security;

create function public.pa_book_get(p_key text) returns jsonb language sql stable set search_path = '' as $$ select data from public.pa_books where key = p_key $$;
-- A save that arrives late must not bring back the record of a deleted account, or of someone closed as underage.
create function public.pa_book_put(p_key text, p_data jsonb) returns void language sql set search_path = '' as $$
  insert into public.pa_books (key, data) select p_key, p_data
    where (p_key not like 'u:%' or exists (select 1 from public.pa_accounts where 'u:' || id = p_key))
      and not exists (select 1 from public.pa_closed where key = p_key and why = 'underage')
  on conflict (key) do update set data = excluded.data, at = now() $$;
create function public.pa_book_drop(p_key text) returns void language sql set search_path = '' as $$ delete from public.pa_books where key = p_key $$;
-- Guests who have not played for 12 months. The privacy page names this time.
create function public.pa_book_tidy() returns void language sql set search_path = '' as $$ delete from public.pa_books where key like 'b:%' and at < now() - interval '365 days' $$;

-- As before, and the record goes too.
create or replace function public.pa_forget(p_id uuid) returns void language plpgsql set search_path = '' as $$
declare k text := 'u:' || p_id; begin
  delete from public.pa_friends where key = k or other = k;
  delete from public.pa_blocks where key = k or other = k;
  delete from public.pa_reports where by_key = k;
  delete from public.pa_books where key = k;
  delete from public.pa_accounts where id = p_id;
end $$;
create or replace function public.pa_close(p_key text, p_why text) returns void language plpgsql set search_path = '' as $$
begin
  insert into public.pa_closed (key, why) values (p_key, p_why) on conflict (key) do update set why = excluded.why, at = now();
  if p_why = 'underage' then
    delete from public.pa_friends where key = p_key or other = p_key;
    delete from public.pa_blocks where key = p_key or other = p_key;
    delete from public.pa_saves where 'u:' || id = p_key;
    delete from public.pa_books where key = p_key;
  end if;
end $$;

do $$ declare o record; begin
  revoke all on public.pa_books from public, anon, authenticated; grant all on public.pa_books to service_role;
  for o in select 'function ' || oid::regprocedure as t from pg_proc where pronamespace = 'public'::regnamespace and proname like 'pa\_%' loop
    execute 'revoke all on ' || o.t || ' from public, anon, authenticated'; execute 'grant execute on ' || o.t || ' to service_role'; end loop;
end $$;
