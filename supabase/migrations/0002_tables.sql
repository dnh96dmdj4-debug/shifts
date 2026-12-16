-- Agencies are the tenant root. Every tenant-owned table below has agency_id.

create table if not exists public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  logo_path text,
  active boolean not null default true,
  timezone text not null default 'Europe/London',
  rounding_minutes integer not null default 0 check (rounding_minutes >= 0 and rounding_minutes <= 1440),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  address text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  agency_id uuid not null references public.agencies (id) on delete cascade,
  role public.user_role not null default 'worker',
  full_name text not null,
  phone text,
  photo_path text,
  status public.profile_status not null default 'invited',
  must_change_password boolean not null default false,
  client_id uuid references public.clients (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.worker_details (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  agency_id uuid not null references public.agencies (id) on delete cascade,
  address text,
  date_of_birth date,
  emergency_contact_name text,
  emergency_contact_phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shifts (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete restrict,
  title text not null check (length(trim(title)) > 0),
  location text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  unpaid_break_minutes integer not null default 0 check (unpaid_break_minutes >= 0),
  pay_rate numeric(10, 2) not null default 0 check (pay_rate >= 0),
  slots integer not null default 1 check (slots >= 0),
  booking_mode public.booking_mode not null default 'instant',
  status public.shift_status not null default 'draft',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shifts_time_order check (end_at > start_at)
);

create table if not exists public.shift_bookings (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  shift_id uuid not null references public.shifts (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  status public.booking_status not null default 'pending',
  booked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shift_bookings_unique unique (shift_id, worker_id)
);

create table if not exists public.availability (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  weekday integer not null check (weekday between 1 and 7),
  period public.availability_period not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint availability_unique unique (worker_id, weekday, period)
);

create table if not exists public.attendance (
  booking_id uuid primary key references public.shift_bookings (id) on delete cascade,
  agency_id uuid not null references public.agencies (id) on delete cascade,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  checked_in_by uuid references auth.users (id) on delete set null,
  checked_out_by uuid references auth.users (id) on delete set null,
  adjusted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_time_order check (
    checked_in_at is null
    or checked_out_at is null
    or checked_out_at > checked_in_at
  )
);

create table if not exists public.timesheets (
  booking_id uuid primary key references public.shift_bookings (id) on delete cascade,
  agency_id uuid not null references public.agencies (id) on delete cascade,
  hours numeric(10, 2) not null default 0 check (hours >= 0),
  status public.timesheet_status not null default 'pending',
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  exported_at timestamptz,
  export_batch_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payslips (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  period_start date not null,
  period_end date not null,
  gross numeric(10, 2) not null default 0 check (gross >= 0),
  net numeric(10, 2) not null default 0 check (net >= 0),
  file_path text not null,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payslips_period_order check (period_end >= period_start)
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (length(trim(type)) > 0),
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  table_name text not null,
  record_id uuid not null,
  "before" jsonb,
  "after" jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
