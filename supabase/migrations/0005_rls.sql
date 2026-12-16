-- Row Level Security and tenant/role helpers.
-- Supabase sets request.jwt.claim.sub for authenticated requests. The local
-- PGlite tests set the same GUC before switching to the authenticated role.

create or replace function public.current_user_id()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

create or replace function public.current_agency_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select agency_id
  from public.profiles
  where id = public.current_user_id();
$$;

create or replace function public.current_role()
returns public.user_role
language sql
security definer
stable
set search_path = public
as $$
  select role
  from public.profiles
  where id = public.current_user_id();
$$;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.current_user_id() to anon, authenticated;
grant execute on function public.current_agency_id() to anon, authenticated;
grant execute on function public.current_role() to anon, authenticated;

alter table public.agencies enable row level security;
alter table public.clients enable row level security;
alter table public.profiles enable row level security;
alter table public.worker_details enable row level security;
alter table public.shifts enable row level security;
alter table public.shift_bookings enable row level security;
alter table public.availability enable row level security;
alter table public.attendance enable row level security;
alter table public.timesheets enable row level security;
alter table public.payslips enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;

-- Admins have full access to their own agency.
drop policy if exists admin_agencies on public.agencies;
create policy admin_agencies on public.agencies
  for all to authenticated
  using (id = public.current_agency_id() and public.current_role() = 'admin')
  with check (id = public.current_agency_id() and public.current_role() = 'admin');

drop policy if exists admin_clients on public.clients;
create policy admin_clients on public.clients
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

drop policy if exists worker_read_clients on public.clients;
create policy worker_read_clients on public.clients
  for select to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() in ('worker', 'admin'));

-- Profiles: workers read self; admins read/manage their agency.
drop policy if exists worker_read_own_profile on public.profiles;
create policy worker_read_own_profile on public.profiles
  for select to authenticated
  using (id = public.current_user_id() and public.current_role() = 'worker');

drop policy if exists worker_update_own_profile on public.profiles;
create policy worker_update_own_profile on public.profiles
  for update to authenticated
  using (id = public.current_user_id() and public.current_role() = 'worker')
  with check (id = public.current_user_id() and public.current_role() = 'worker');

drop policy if exists admin_profiles on public.profiles;
create policy admin_profiles on public.profiles
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

-- Worker details.
drop policy if exists worker_own_details on public.worker_details;
create policy worker_own_details on public.worker_details
  for all to authenticated
  using (profile_id = public.current_user_id() and public.current_role() = 'worker')
  with check (profile_id = public.current_user_id() and public.current_role() = 'worker');

drop policy if exists admin_worker_details on public.worker_details;
create policy admin_worker_details on public.worker_details
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

-- Shifts: workers only see published shifts in their agency.
drop policy if exists worker_read_published_shifts on public.shifts;
create policy worker_read_published_shifts on public.shifts
  for select to authenticated
  using (
    agency_id = public.current_agency_id()
    and status = 'published'
    and public.current_role() = 'worker'
  );

drop policy if exists admin_shifts on public.shifts;
create policy admin_shifts on public.shifts
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

-- Bookings: workers own only; admins manage agency bookings.
drop policy if exists worker_own_bookings on public.shift_bookings;
create policy worker_own_bookings on public.shift_bookings
  for all to authenticated
  using (worker_id = public.current_user_id() and public.current_role() = 'worker')
  with check (worker_id = public.current_user_id() and public.current_role() = 'worker');

drop policy if exists admin_bookings on public.shift_bookings;
create policy admin_bookings on public.shift_bookings
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

-- Availability.
drop policy if exists worker_own_availability on public.availability;
create policy worker_own_availability on public.availability
  for all to authenticated
  using (worker_id = public.current_user_id() and public.current_role() = 'worker')
  with check (worker_id = public.current_user_id() and public.current_role() = 'worker');

drop policy if exists admin_availability on public.availability;
create policy admin_availability on public.availability
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

-- Attendance, timesheets and payslips are private to the worker or agency admin.
drop policy if exists worker_own_attendance on public.attendance;
create policy worker_own_attendance on public.attendance
  for select to authenticated
  using (
    public.current_role() = 'worker'
    and booking_id in (
      select id from public.shift_bookings where worker_id = public.current_user_id()
    )
  );

drop policy if exists admin_attendance on public.attendance;
create policy admin_attendance on public.attendance
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

drop policy if exists worker_own_timesheets on public.timesheets;
create policy worker_own_timesheets on public.timesheets
  for select to authenticated
  using (
    public.current_role() = 'worker'
    and booking_id in (
      select id from public.shift_bookings where worker_id = public.current_user_id()
    )
  );

drop policy if exists admin_timesheets on public.timesheets;
create policy admin_timesheets on public.timesheets
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

drop policy if exists worker_own_payslips on public.payslips;
create policy worker_own_payslips on public.payslips
  for select to authenticated
  using (worker_id = public.current_user_id() and public.current_role() = 'worker');

drop policy if exists admin_payslips on public.payslips;
create policy admin_payslips on public.payslips
  for all to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin')
  with check (agency_id = public.current_agency_id() and public.current_role() = 'admin');

-- Push subscriptions and notifications.
drop policy if exists worker_own_push_subscriptions on public.push_subscriptions;
create policy worker_own_push_subscriptions on public.push_subscriptions
  for all to authenticated
  using (profile_id = public.current_user_id() and public.current_role() = 'worker')
  with check (profile_id = public.current_user_id() and public.current_role() = 'worker');

drop policy if exists worker_own_notifications on public.notifications;
create policy worker_own_notifications on public.notifications
  for select to authenticated
  using (profile_id = public.current_user_id() and public.current_role() = 'worker');

drop policy if exists worker_mark_notifications_read on public.notifications;
create policy worker_mark_notifications_read on public.notifications
  for update to authenticated
  using (profile_id = public.current_user_id() and public.current_role() = 'worker')
  with check (profile_id = public.current_user_id() and public.current_role() = 'worker');

-- Audit log is admin-only.
drop policy if exists admin_audit_log on public.audit_log;
create policy admin_audit_log on public.audit_log
  for select to authenticated
  using (agency_id = public.current_agency_id() and public.current_role() = 'admin');

-- Role and agency_id changes are owner-only. Service-role calls have no JWT sub.
create or replace function public.block_privileged_column_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_id() is not null and public.current_role() is distinct from 'owner' then
    if tg_table_name = 'profiles'
       and (new.role is distinct from old.role or new.agency_id is distinct from old.agency_id) then
      raise exception 'Only the owner can change role or agency_id';
    end if;
    if tg_table_name <> 'profiles' and new.agency_id is distinct from old.agency_id then
      raise exception 'Only the owner can change agency_id';
    end if;
  end if;
  return new;
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'clients', 'worker_details', 'shifts', 'shift_bookings',
    'availability', 'attendance', 'timesheets', 'payslips',
    'push_subscriptions', 'notifications', 'audit_log'
  ]
  loop
    execute format('drop trigger if exists block_privileged_column_changes on public.%I', tbl);
    execute format(
      'create trigger block_privileged_column_changes before update on public.%I for each row execute function public.block_privileged_column_changes()',
      tbl
    );
  end loop;
end
$$;

-- Workers may update only safe profile fields.
create or replace function public.enforce_worker_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_id() = new.id and public.current_role() = 'worker' then
    if new.role is distinct from old.role
      or new.agency_id is distinct from old.agency_id
      or new.status is distinct from old.status
      or new.must_change_password is distinct from old.must_change_password
      or new.client_id is distinct from old.client_id then
      raise exception 'Workers can only update full_name, phone and photo_path';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_worker_profile_update on public.profiles;
create trigger enforce_worker_profile_update
  before update on public.profiles
  for each row execute function public.enforce_worker_profile_update();
