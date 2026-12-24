-- Reports are forgotten after 90 days, as in the game's own file store (KEEP in server/store.js), so that what the privacy notice says is true.
-- The game server already calls this every five minutes to hear of new closures, which makes it the place to do it.
create index if not exists pa_reports_at on public.pa_reports (at);
create or replace function public.pa_closed_since(p_seconds int) returns jsonb language sql volatile set search_path = '' as $$
  delete from public.pa_reports where at < now() - interval '90 days';
  select coalesce(jsonb_agg(jsonb_build_object('key', key, 'why', why)), '[]') from public.pa_closed where at > now() - make_interval(secs => p_seconds) $$;
revoke all on function public.pa_closed_since(int) from public, anon, authenticated;
grant execute on function public.pa_closed_since(int) to service_role;
