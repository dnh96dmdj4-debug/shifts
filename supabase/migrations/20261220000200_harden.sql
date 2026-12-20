-- Hardening from the Supabase security advisor.

-- Agency picker: a narrow security definer function returning three columns,
-- wrapped in a security invoker view so the view itself follows RLS rules.
create or replace function public.agencies_directory()
returns table (name text, slug text, logo_path text)
language sql stable security definer set search_path = '' as $$
  select a.name, a.slug, a.logo_path from public.agencies a where a.active order by a.name
$$;
drop view if exists public.agencies_public;
create view public.agencies_public with (security_invoker = true) as
  select name, slug, logo_path from public.agencies_directory();
grant select on public.agencies_public to anon, authenticated;
grant execute on function public.agencies_directory() to anon, authenticated, service_role;

-- Fixed search paths.
alter function public.set_updated_at() set search_path = '';
alter function public.calc_hours(timestamptz, timestamptz, int, int) set search_path = '';

-- Trigger functions are never called directly.
revoke execute on function public.write_audit() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;

-- Identity helpers are only needed by signed-in users (inside RLS policies).
revoke execute on function public.current_agency_id(), public.app_role(), public.is_admin() from public, anon;
grant execute on function public.current_agency_id(), public.app_role(), public.is_admin() to authenticated, service_role;
