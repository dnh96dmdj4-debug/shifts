-- Explicit privileges. Newer Supabase projects do not grant table access to API roles by default.
-- Row level security still decides which rows each user can see.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
revoke all on public.login_attempts from authenticated;
grant select on public.agencies_public to anon, authenticated;
grant execute on function public.current_agency_id(), public.app_role(), public.is_admin(), public.calc_hours(timestamptz, timestamptz, int, int) to authenticated, service_role;
grant execute on function public.book_shift(uuid, uuid), public.decide_booking(uuid, boolean), public.cancel_my_booking(uuid), public.shift_counts(uuid[]), public.hit_rate_limit(text, int, int) to service_role;
