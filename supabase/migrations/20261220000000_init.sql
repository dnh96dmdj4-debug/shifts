-- Rota: initial schema, row level security, functions and storage.
-- Applies cleanly to a fresh Supabase project.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  logo_path text,
  active boolean not null default true,
  timezone text not null default 'Europe/London',
  rounding_minutes int not null default 0 check (rounding_minutes in (0, 5, 6, 10, 15, 30)),
  cancel_cutoff_hours int not null default 24 check (cancel_cutoff_hours between 0 and 168),
  retention_months int not null default 72 check (retention_months between 12 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  name text not null,
  address text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  agency_id uuid references public.agencies(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'worker', 'supervisor')),
  full_name text not null,
  email text,
  phone text,
  photo_path text,
  status text not null default 'invited' check (status in ('invited', 'active', 'suspended')),
  must_change_password boolean not null default true,
  client_id uuid references public.clients(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (role = 'owner' or agency_id is not null),
  check (role <> 'supervisor' or client_id is not null)
);

create table public.worker_details (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  agency_id uuid not null references public.agencies(id) on delete cascade,
  address text,
  date_of_birth date,
  emergency_contact_name text,
  emergency_contact_phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict,
  title text not null,
  location text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  unpaid_break_minutes int not null default 0 check (unpaid_break_minutes between 0 and 240),
  pay_rate numeric(8, 2) not null check (pay_rate >= 0),
  slots int not null default 1 check (slots between 1 and 500),
  booking_mode text not null default 'instant' check (booking_mode in ('instant', 'approval')),
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);

create table public.shift_bookings (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  shift_id uuid not null references public.shifts(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('pending', 'confirmed', 'declined', 'cancelled', 'waitlist')),
  booked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shift_id, worker_id)
);

create table public.availability (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  weekday int not null check (weekday between 1 and 7),
  period text not null check (period in ('morning', 'afternoon', 'night')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (worker_id, weekday, period)
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  booking_id uuid not null unique references public.shift_bookings(id) on delete cascade,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  checked_in_by uuid references public.profiles(id),
  checked_out_by uuid references public.profiles(id),
  gps_accuracy_m numeric,
  adjusted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.export_batches (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  label text not null,
  week_start date not null,
  row_count int not null,
  csv text not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.timesheets (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  booking_id uuid not null unique references public.shift_bookings(id) on delete cascade,
  hours numeric(6, 2) not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'exported')),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  exported_at timestamptz,
  export_batch_id uuid references public.export_batches(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payslips (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  gross numeric(10, 2) not null check (gross >= 0),
  net numeric(10, 2) not null check (net >= 0),
  file_path text not null,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (period_end >= period_start)
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notification_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  push_enabled boolean not null default true,
  email_enabled boolean not null default true,
  quiet_start time,
  quiet_end time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  dedupe_key text unique,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid,
  actor_id uuid,
  action text not null,
  table_name text not null,
  record_id uuid,
  reason text,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.login_attempts (
  id bigserial primary key,
  key text not null,
  created_at timestamptz not null default now()
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['agencies','clients','profiles','worker_details','shifts','shift_bookings','availability',
    'attendance','export_batches','timesheets','payslips','push_subscriptions','notification_preferences','notifications','audit_log']
  loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Indexes
create index on public.clients (agency_id);
create index on public.profiles (agency_id, role);
create index on public.shifts (agency_id, start_at);
create index on public.shifts (status, start_at);
create index on public.shift_bookings (agency_id, status);
create index on public.shift_bookings (worker_id, status);
create index on public.availability (agency_id);
create index on public.attendance (agency_id);
create index on public.timesheets (agency_id, status);
create index on public.payslips (agency_id, worker_id);
create index on public.notifications (profile_id, read_at);
create index on public.audit_log (agency_id, created_at desc);
create index on public.login_attempts (key, created_at);

-- Public view for the agency picker: name, slug and logo only.
create view public.agencies_public with (security_barrier = true) as
  select name, slug, logo_path from public.agencies where active;
grant select on public.agencies_public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Identity helpers (security definer so they can read profiles under RLS)
-- Note: "current_role" is a reserved SQL function, so the role helper is app_role().
-- ---------------------------------------------------------------------------
create or replace function public.current_agency_id() returns uuid
language sql stable security definer set search_path = public as $$
  select agency_id from public.profiles where id = auth.uid() and status <> 'suspended' and deleted_at is null
$$;

create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and status <> 'suspended' and deleted_at is null
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app_role() = 'admin', false)
$$;

-- ---------------------------------------------------------------------------
-- Guard: only the owner (or service role) may change role, agency or client.
-- Workers may only change a limited set of their own fields.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text := public.app_role();
begin
  if auth.uid() is null then return new; end if; -- service role / server
  if r = 'owner' then return new; end if;
  if new.role is distinct from old.role or new.agency_id is distinct from old.agency_id then
    raise exception 'Not allowed to change role or agency';
  end if;
  if r = 'admin' then
    if new.role = 'owner' then raise exception 'Not allowed'; end if;
    return new;
  end if;
  -- worker / supervisor editing themselves
  if new.id <> auth.uid() then raise exception 'Not allowed'; end if;
  if new.status is distinct from old.status
     or new.client_id is distinct from old.client_id
     or new.email is distinct from old.email
     or new.deleted_at is distinct from old.deleted_at then
    raise exception 'Not allowed to change these fields';
  end if;
  return new;
end $$;
create trigger guard_profile_update before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Audit triggers on attendance, timesheets and payslips
-- ---------------------------------------------------------------------------
create or replace function public.write_audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (agency_id, actor_id, action, table_name, record_id, reason, before, after)
  values (
    coalesce(new.agency_id, old.agency_id),
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    coalesce(new.id, old.id),
    nullif(current_setting('rota.reason', true), ''),
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;
create trigger audit_attendance after update on public.attendance for each row execute function public.write_audit();
create trigger audit_timesheets after update on public.timesheets for each row execute function public.write_audit();
create trigger audit_payslips after update or delete on public.payslips for each row execute function public.write_audit();

-- ---------------------------------------------------------------------------
-- Hours calculation: (out - in) - unpaid break, rounded to agency setting.
-- ---------------------------------------------------------------------------
create or replace function public.calc_hours(p_in timestamptz, p_out timestamptz, p_break int, p_round int)
returns numeric language sql immutable as $$
  select case
    when p_in is null or p_out is null or p_out <= p_in then 0
    else round(
      (case when p_round > 0
        then round(greatest(0, extract(epoch from (p_out - p_in)) / 60 - p_break) / p_round) * p_round
        else greatest(0, extract(epoch from (p_out - p_in)) / 60 - p_break) end) / 60.0, 2)
  end
$$;

-- ---------------------------------------------------------------------------
-- Booking: slot-safe, overlap-safe. Locks the shift row so two workers can
-- never take the last place at the same time.
-- ---------------------------------------------------------------------------
create or replace function public.book_shift(p_shift_id uuid, p_worker_id uuid default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  s public.shifts;
  w uuid;
  caller_role text := public.app_role();
  confirmed int;
  result text;
begin
  select * into s from public.shifts where id = p_shift_id for update;
  if not found or s.agency_id is distinct from public.current_agency_id() then
    raise exception 'Shift not found';
  end if;

  if caller_role = 'admin' and p_worker_id is not null then
    w := p_worker_id;
    if not exists (select 1 from public.profiles where id = w and agency_id = s.agency_id and role = 'worker' and status = 'active') then
      raise exception 'Worker not found';
    end if;
  elsif caller_role = 'worker' then
    w := auth.uid();
    if s.status <> 'published' then raise exception 'Shift not open'; end if;
  else
    raise exception 'Not allowed';
  end if;

  if s.start_at < now() then raise exception 'Shift has started'; end if;

  if exists (
    select 1 from public.shift_bookings b join public.shifts o on o.id = b.shift_id
    where b.worker_id = w and b.status in ('confirmed', 'pending') and o.id <> s.id and o.status <> 'cancelled'
      and tstzrange(o.start_at, o.end_at) && tstzrange(s.start_at, s.end_at)
  ) then
    raise exception 'Overlaps another shift';
  end if;

  select count(*) into confirmed from public.shift_bookings where shift_id = s.id and status = 'confirmed';

  if caller_role = 'admin' then
    result := case when confirmed < s.slots then 'confirmed' else 'waitlist' end;
  elsif s.booking_mode = 'approval' then
    result := 'pending';
  else
    result := case when confirmed < s.slots then 'confirmed' else 'waitlist' end;
  end if;

  insert into public.shift_bookings (agency_id, shift_id, worker_id, status)
  values (s.agency_id, s.id, w, result)
  on conflict (shift_id, worker_id) do update
    set status = excluded.status, booked_at = now()
    where public.shift_bookings.status in ('cancelled', 'declined');

  return result;
end $$;

create or replace function public.decide_booking(p_booking_id uuid, p_approve boolean)
returns text language plpgsql security definer set search_path = public as $$
declare b public.shift_bookings; s public.shifts; confirmed int; result text;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  select * into b from public.shift_bookings where id = p_booking_id;
  if not found or b.agency_id <> public.current_agency_id() then raise exception 'Booking not found'; end if;
  select * into s from public.shifts where id = b.shift_id for update;
  if not p_approve then
    result := 'declined';
  else
    select count(*) into confirmed from public.shift_bookings where shift_id = s.id and status = 'confirmed';
    result := case when confirmed < s.slots then 'confirmed' else 'waitlist' end;
  end if;
  update public.shift_bookings set status = result where id = b.id;
  return result;
end $$;

create or replace function public.cancel_my_booking(p_booking_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare b public.shift_bookings; s public.shifts; a public.agencies; nxt uuid;
begin
  select * into b from public.shift_bookings where id = p_booking_id and worker_id = auth.uid();
  if not found then raise exception 'Booking not found'; end if;
  select * into s from public.shifts where id = b.shift_id for update;
  select * into a from public.agencies where id = s.agency_id;
  if s.start_at - make_interval(hours => a.cancel_cutoff_hours) < now() then
    raise exception 'Too late to cancel. Contact your agency.';
  end if;
  update public.shift_bookings set status = 'cancelled' where id = b.id;
  -- promote the first waitlisted worker
  if b.status = 'confirmed' then
    select id into nxt from public.shift_bookings where shift_id = s.id and status = 'waitlist' order by booked_at limit 1;
    if nxt is not null then update public.shift_bookings set status = 'confirmed' where id = nxt; end if;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Rate limiting helper used by the server for login and scan endpoints.
-- ---------------------------------------------------------------------------
create or replace function public.hit_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.login_attempts where created_at < now() - interval '1 day';
  select count(*) into n from public.login_attempts where key = p_key and created_at > now() - make_interval(secs => p_window_seconds);
  if n >= p_max then return true; end if;
  insert into public.login_attempts (key) values (p_key);
  return false;
end $$;
revoke execute on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.hit_rate_limit(text, int, int) to service_role;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.agencies enable row level security;
alter table public.clients enable row level security;
alter table public.profiles enable row level security;
alter table public.worker_details enable row level security;
alter table public.shifts enable row level security;
alter table public.shift_bookings enable row level security;
alter table public.availability enable row level security;
alter table public.attendance enable row level security;
alter table public.export_batches enable row level security;
alter table public.timesheets enable row level security;
alter table public.payslips enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;
alter table public.login_attempts enable row level security;

-- agencies: members read their own agency; admins update it.
create policy agencies_read on public.agencies for select to authenticated using (id = public.current_agency_id());
create policy agencies_admin_update on public.agencies for update to authenticated
  using (id = public.current_agency_id() and public.is_admin()) with check (id = public.current_agency_id());

-- clients
create policy clients_admin on public.clients for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin())
  with check (agency_id = public.current_agency_id() and public.is_admin());
create policy clients_worker_read on public.clients for select to authenticated
  using (agency_id = public.current_agency_id() and public.app_role() = 'worker');

-- profiles
create policy profiles_self_read on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin on public.profiles for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin() and role in ('worker', 'supervisor', 'admin'))
  with check (agency_id = public.current_agency_id() and public.is_admin() and role in ('worker', 'supervisor', 'admin'));

-- worker_details
create policy wd_admin on public.worker_details for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin())
  with check (agency_id = public.current_agency_id() and public.is_admin());
create policy wd_self_read on public.worker_details for select to authenticated using (profile_id = auth.uid());
create policy wd_self_update on public.worker_details for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- shifts
create policy shifts_admin on public.shifts for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin())
  with check (agency_id = public.current_agency_id() and public.is_admin());
create policy shifts_worker_read on public.shifts for select to authenticated
  using (agency_id = public.current_agency_id() and public.app_role() = 'worker'
    and (status = 'published' or exists (select 1 from public.shift_bookings b where b.shift_id = shifts.id and b.worker_id = auth.uid())));

-- bookings (workers create through book_shift())
create policy bookings_admin on public.shift_bookings for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin())
  with check (agency_id = public.current_agency_id() and public.is_admin());
create policy bookings_self_read on public.shift_bookings for select to authenticated using (worker_id = auth.uid());

-- availability
create policy avail_admin_read on public.availability for select to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin());
create policy avail_self on public.availability for all to authenticated
  using (worker_id = auth.uid())
  with check (worker_id = auth.uid() and agency_id = public.current_agency_id());

-- attendance, timesheets: admin full, worker read own
create policy att_admin on public.attendance for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin())
  with check (agency_id = public.current_agency_id() and public.is_admin());
create policy att_self_read on public.attendance for select to authenticated
  using (exists (select 1 from public.shift_bookings b where b.id = booking_id and b.worker_id = auth.uid()));

create policy ts_admin on public.timesheets for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin())
  with check (agency_id = public.current_agency_id() and public.is_admin());
create policy ts_self_read on public.timesheets for select to authenticated
  using (exists (select 1 from public.shift_bookings b where b.id = booking_id and b.worker_id = auth.uid()));

create policy batches_admin on public.export_batches for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin())
  with check (agency_id = public.current_agency_id() and public.is_admin());

-- payslips
create policy payslips_admin on public.payslips for all to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin())
  with check (agency_id = public.current_agency_id() and public.is_admin());
create policy payslips_self_read on public.payslips for select to authenticated
  using (worker_id = auth.uid() and public.app_role() = 'worker');

-- push, preferences, notifications: own rows only
create policy push_self on public.push_subscriptions for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy prefs_self on public.notification_preferences for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy notif_self_read on public.notifications for select to authenticated using (profile_id = auth.uid());
create policy notif_self_update on public.notifications for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- audit log: admins read their agency
create policy audit_admin_read on public.audit_log for select to authenticated
  using (agency_id = public.current_agency_id() and public.is_admin());

-- login_attempts: no policies, server only.
-- Supervisors and the owner get no table policies: they act only through server code.

-- ---------------------------------------------------------------------------
-- Storage: private buckets, paths agency_id/worker_id/file
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp']),
  ('payslips', 'payslips', false, 5242880, array['application/pdf']),
  ('logos', 'logos', true, 1048576, array['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'])
on conflict (id) do nothing;

create policy storage_admin_rw on storage.objects for all to authenticated
  using (bucket_id in ('photos', 'payslips') and (storage.foldername(name))[1] = public.current_agency_id()::text and public.is_admin())
  with check (bucket_id in ('photos', 'payslips') and (storage.foldername(name))[1] = public.current_agency_id()::text and public.is_admin());
create policy storage_self_read on storage.objects for select to authenticated
  using (bucket_id in ('photos', 'payslips') and (storage.foldername(name))[1] = public.current_agency_id()::text
    and (storage.foldername(name))[2] = auth.uid()::text);
create policy storage_logos_read on storage.objects for select to anon, authenticated using (bucket_id = 'logos');

-- Function grants
revoke execute on function public.book_shift(uuid, uuid) from public, anon;
revoke execute on function public.decide_booking(uuid, boolean) from public, anon;
revoke execute on function public.cancel_my_booking(uuid) from public, anon;
grant execute on function public.book_shift(uuid, uuid) to authenticated;
grant execute on function public.decide_booking(uuid, boolean) to authenticated;
grant execute on function public.cancel_my_booking(uuid) to authenticated;

-- Places filled per shift, for the worker app (workers cannot read other workers' bookings).
create or replace function public.shift_counts(p_ids uuid[])
returns table (shift_id uuid, confirmed int) language sql stable security definer set search_path = public as $$
  select s.id, (select count(*)::int from public.shift_bookings b where b.shift_id = s.id and b.status = 'confirmed')
  from public.shifts s
  where s.id = any(p_ids) and s.agency_id = public.current_agency_id()
$$;
revoke execute on function public.shift_counts(uuid[]) from public, anon;
grant execute on function public.shift_counts(uuid[]) to authenticated;
