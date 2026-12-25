-- Someone found to be under 18 keeps nothing with the game, and that includes the sign-in itself: the email address, name and
-- picture that Google or Discord gave. The game server deletes that at Supabase when it closes such an account (server/accounts.js).
-- This lists the ones still there, for an account closed by hand with pa_close in the SQL Editor, or when Supabase did not answer at the time.
-- The server asks every five minutes. An account's row here goes with its sign-in, so each one is listed only until it is done.
create function public.pa_underage_left() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(a.id), '[]') from public.pa_accounts a join public.pa_closed c on c.key = 'u:' || a.id where c.why = 'underage' $$;
revoke all on function public.pa_underage_left() from public, anon, authenticated;
grant execute on function public.pa_underage_left() to service_role;
