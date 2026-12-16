-- Tenant and common lookup indexes.
create index if not exists profiles_agency_role_status_idx
  on public.profiles (agency_id, role, status);
create index if not exists profiles_agency_client_idx
  on public.profiles (agency_id, client_id);
create index if not exists worker_details_agency_idx
  on public.worker_details (agency_id);
create index if not exists clients_agency_idx
  on public.clients (agency_id, active);
create index if not exists shifts_agency_start_idx
  on public.shifts (agency_id, start_at);
create index if not exists shifts_agency_status_start_idx
  on public.shifts (agency_id, status, start_at);
create index if not exists shift_bookings_shift_idx
  on public.shift_bookings (shift_id);
create index if not exists shift_bookings_worker_idx
  on public.shift_bookings (worker_id, status);
create index if not exists shift_bookings_agency_status_idx
  on public.shift_bookings (agency_id, status);
create index if not exists availability_agency_worker_idx
  on public.availability (agency_id, worker_id);
create index if not exists attendance_agency_check_in_idx
  on public.attendance (agency_id, checked_in_at);
create index if not exists timesheets_agency_status_idx
  on public.timesheets (agency_id, status);
create index if not exists payslips_agency_worker_period_idx
  on public.payslips (agency_id, worker_id, period_start, period_end);
create index if not exists push_subscriptions_profile_idx
  on public.push_subscriptions (profile_id);
create index if not exists notifications_profile_unread_idx
  on public.notifications (profile_id, read_at);
create index if not exists audit_log_agency_created_idx
  on public.audit_log (agency_id, created_at desc);

-- Public agency picker data only. No id, agency_id, active, timezone, etc.
create or replace view public.agencies_public as
select
  name,
  slug,
  logo_path
from public.agencies
where active = true;

grant select on public.agencies_public to anon, authenticated;
