-- Security tests. Run against a database with the migration applied:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.test.sql
-- Each check raises an exception on failure. Everything runs in one transaction
-- and is rolled back. Use a local or staging database, never production.
begin;

-- Fixtures (as table owner) ---------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@one.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'b@one.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'c@two.test'),
  ('00000000-0000-0000-0000-0000000000d1', 'admin@one.test'),
  ('00000000-0000-0000-0000-0000000000d2', 'admin@two.test'),
  ('00000000-0000-0000-0000-0000000000e1', 'sup@one.test');

insert into agencies (id, name, slug) values
  ('10000000-0000-0000-0000-000000000001', 'Agency one', 'agency-one'),
  ('10000000-0000-0000-0000-000000000002', 'Agency two', 'agency-two');
insert into clients (id, agency_id, name) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Client one'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'Client two');
insert into profiles (id, agency_id, role, full_name, status, client_id) values
  ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', 'worker', 'Worker A', 'active', null),
  ('00000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-000000000001', 'worker', 'Worker B', 'active', null),
  ('00000000-0000-0000-0000-0000000000c2', '10000000-0000-0000-0000-000000000002', 'worker', 'Worker C', 'active', null),
  ('00000000-0000-0000-0000-0000000000d1', '10000000-0000-0000-0000-000000000001', 'admin', 'Admin one', 'active', null),
  ('00000000-0000-0000-0000-0000000000d2', '10000000-0000-0000-0000-000000000002', 'admin', 'Admin two', 'active', null),
  ('00000000-0000-0000-0000-0000000000e1', '10000000-0000-0000-0000-000000000001', 'supervisor', 'Sup one', 'active', '20000000-0000-0000-0000-000000000001');
insert into shifts (id, agency_id, client_id, title, start_at, end_at, pay_rate, slots, booking_mode, status) values
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
   'One slot', now() + interval '2 days', now() + interval '2 days 8 hours', 12.5, 1, 'instant', 'published'),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
   'Overlapping', now() + interval '2 days 2 hours', now() + interval '2 days 6 hours', 12.5, 5, 'instant', 'published'),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002',
   'Other agency', now() + interval '3 days', now() + interval '3 days 8 hours', 12.5, 5, 'instant', 'published'),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
   'Draft', now() + interval '4 days', now() + interval '4 days 8 hours', 12.5, 5, 'instant', 'draft');
insert into payslips (agency_id, worker_id, period_start, period_end, gross, net, file_path) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', '2026-11-01', '2026-11-30', 1000, 850, 'x/a.pdf'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b1', '2026-11-01', '2026-11-30', 900, 780, 'x/b.pdf');

-- Static checks ----------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_tables where schemaname = 'public' and not rowsecurity) then
    raise exception 'FAIL: a public table has RLS disabled';
  end if;
  if (select array_agg(column_name::text order by column_name) from information_schema.columns
      where table_schema = 'public' and table_name = 'agencies_public') <> array['logo_path','name','slug'] then
    raise exception 'FAIL: agencies_public exposes extra columns';
  end if;
  if public.calc_hours('2026-01-01 08:00Z', '2026-01-01 16:00Z', 30, 0) <> 7.5 then raise exception 'FAIL: calc_hours'; end if;
  if public.calc_hours('2026-01-01 08:00Z', '2026-01-01 16:07Z', 30, 15) <> 7.5 then raise exception 'FAIL: calc_hours rounding'; end if;
  raise notice 'PASS static checks';
end $$;

-- Worker A ---------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  if (select count(*) from profiles) <> 1 then raise exception 'FAIL: worker A can see other profiles'; end if;
  if (select count(*) from payslips) <> 1 then raise exception 'FAIL: worker A can see other payslips'; end if;
  if exists (select 1 from shifts where agency_id = '10000000-0000-0000-0000-000000000002') then raise exception 'FAIL: cross-agency shifts visible'; end if;
  if exists (select 1 from shifts where status = 'draft') then raise exception 'FAIL: worker sees draft shifts'; end if;
  raise notice 'PASS worker A isolation';
end $$;

do $$ begin
  update profiles set role = 'admin' where id = auth.uid();
  raise exception 'FAIL: worker made themselves admin';
exception when others then
  if sqlerrm like 'FAIL%' then raise; end if;
  raise notice 'PASS worker cannot change role (%)', sqlerrm;
end $$;

do $$ begin
  update profiles set status = 'active', full_name = 'Worker A renamed' where id = auth.uid();
  if (select full_name from profiles where id = auth.uid()) <> 'Worker A renamed' then raise exception 'FAIL: worker cannot update own name'; end if;
  raise notice 'PASS worker updates own name';
end $$;

do $$ declare r text; begin
  r := book_shift('30000000-0000-0000-0000-000000000001');
  if r <> 'confirmed' then raise exception 'FAIL: first booking not confirmed: %', r; end if;
  begin
    perform book_shift('30000000-0000-0000-0000-000000000002');
    raise exception 'FAIL: overlapping booking allowed';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  begin
    perform book_shift('30000000-0000-0000-0000-000000000003');
    raise exception 'FAIL: booked other agency shift';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  begin
    insert into shift_bookings (agency_id, shift_id, worker_id, status)
      values ('10000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000004', auth.uid(), 'confirmed');
    raise exception 'FAIL: worker inserted booking directly';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  raise notice 'PASS booking, overlap and tenant rules';
end $$;

-- Worker B takes the (now full) last slot -> waitlist
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
do $$ begin
  if book_shift('30000000-0000-0000-0000-000000000001') <> 'waitlist' then raise exception 'FAIL: full shift did not waitlist'; end if;
  if (select count(*) from shift_bookings) <> 1 then raise exception 'FAIL: worker B sees other bookings'; end if;
  raise notice 'PASS last slot gives waitlist';
end $$;

-- Admin of agency one ---------------------------------------------------------
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
do $$ begin
  if exists (select 1 from shifts where agency_id <> '10000000-0000-0000-0000-000000000001') then raise exception 'FAIL: admin sees other agency'; end if;
  if exists (select 1 from profiles where agency_id <> '10000000-0000-0000-0000-000000000001') then raise exception 'FAIL: admin sees other agency profiles'; end if;
  if (select count(*) from payslips) <> 2 then raise exception 'FAIL: admin cannot see own agency payslips'; end if;
  begin
    update profiles set agency_id = '10000000-0000-0000-0000-000000000002' where id = '00000000-0000-0000-0000-0000000000a1';
    raise exception 'FAIL: admin moved worker to another agency';
  exception when others then if sqlerrm like 'FAIL%' then raise; end if; end;
  raise notice 'PASS admin scoped to own agency';
end $$;

-- Supervisor -----------------------------------------------------------------
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
do $$ begin
  if (select count(*) from payslips) <> 0 then raise exception 'FAIL: supervisor can read payslips'; end if;
  if (select count(*) from shifts) <> 0 then raise exception 'FAIL: supervisor can read shifts'; end if;
  if (select count(*) from attendance) <> 0 then raise exception 'FAIL: supervisor can read attendance'; end if;
  raise notice 'PASS supervisor reads nothing';
end $$;

-- Anonymous ------------------------------------------------------------------
reset role;
set local role anon;
do $$ begin
  if (select count(*) from agencies_public) <> 2 then raise exception 'FAIL: picker view not readable'; end if;
  begin
    perform 1 from agencies;
    if (select count(*) from agencies) > 0 then raise exception 'FAIL: anon reads agencies'; end if;
  exception when insufficient_privilege then null; end;
  raise notice 'PASS anonymous sees picker only';
end $$;

rollback;
