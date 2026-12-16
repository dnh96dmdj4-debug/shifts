-- updated_at maintenance for every table that has the column.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'agencies',
    'clients',
    'profiles',
    'worker_details',
    'shifts',
    'shift_bookings',
    'availability',
    'attendance',
    'timesheets',
    'payslips',
    'push_subscriptions',
    'notifications',
    'audit_log'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', tbl);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      tbl
    );
  end loop;
end
$$;

-- Audit trail for sensitive updates.
create or replace function public.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_agency_id uuid;
  v_actor_id uuid;
  v_record_id uuid;
begin
  v_actor_id := nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;

  v_agency_id := coalesce(
    (to_jsonb(new) ->> 'agency_id')::uuid,
    (to_jsonb(old) ->> 'agency_id')::uuid
  );

  v_record_id := coalesce(
    (to_jsonb(new) ->> 'id')::uuid,
    (to_jsonb(old) ->> 'id')::uuid,
    (to_jsonb(new) ->> 'booking_id')::uuid,
    (to_jsonb(old) ->> 'booking_id')::uuid
  );

  insert into public.audit_log (agency_id, actor_id, action, table_name, record_id, "before", "after")
  values (
    v_agency_id,
    v_actor_id,
    tg_op,
    tg_table_name,
    v_record_id,
    to_jsonb(old),
    to_jsonb(new)
  );

  return null;
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['attendance', 'timesheets', 'payslips']
  loop
    execute format('drop trigger if exists write_audit_log on public.%I', tbl);
    execute format(
      'create trigger write_audit_log after update on public.%I for each row execute function public.write_audit_log()',
      tbl
    );
  end loop;
end
$$;
