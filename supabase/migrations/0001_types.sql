-- Core Postgres types used across Rota.
-- Supabase already provides the auth schema; the local test harness creates a
-- minimal auth.users table so migrations can be applied to a fresh PGlite DB.

create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key
);

-- Supabase provides these roles. Create them when running migrations against a
-- plain Postgres/PGlite test database so grants can be applied.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated;
  end if;
end
$$;

do $$
begin
  create type public.user_role as enum ('owner', 'admin', 'worker', 'supervisor');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.profile_status as enum ('invited', 'active', 'suspended');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.booking_mode as enum ('instant', 'approval');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.shift_status as enum ('draft', 'published', 'cancelled');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.booking_status as enum ('pending', 'confirmed', 'declined', 'cancelled', 'waitlist');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.availability_period as enum ('morning', 'afternoon', 'night');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.timesheet_status as enum ('pending', 'approved', 'exported');
exception
  when duplicate_object then null;
end
$$;
