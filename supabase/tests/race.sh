#!/usr/bin/env bash
# Race test: two workers book the last slot at the same moment.
# Usage: PSQL="psql -h localhost -U postgres -d rota" supabase/tests/race.sh   (local/staging only)
set -euo pipefail
P=${PSQL:-psql}
$P -q -v ON_ERROR_STOP=1 <<'SQL'
delete from shift_bookings where shift_id = '40000000-0000-0000-0000-000000000001';
delete from shifts where id = '40000000-0000-0000-0000-000000000001';
insert into auth.users (id,email) values ('00000000-0000-0000-0000-0000000000f1','r1@t'),('00000000-0000-0000-0000-0000000000f2','r2@t') on conflict do nothing;
insert into agencies (id,name,slug) values ('10000000-0000-0000-0000-0000000000ff','Race','race-test') on conflict do nothing;
insert into clients (id,agency_id,name) values ('20000000-0000-0000-0000-0000000000ff','10000000-0000-0000-0000-0000000000ff','C') on conflict do nothing;
insert into profiles (id,agency_id,role,full_name,status) values
 ('00000000-0000-0000-0000-0000000000f1','10000000-0000-0000-0000-0000000000ff','worker','R1','active'),
 ('00000000-0000-0000-0000-0000000000f2','10000000-0000-0000-0000-0000000000ff','worker','R2','active') on conflict do nothing;
insert into shifts (id,agency_id,client_id,title,start_at,end_at,pay_rate,slots,status) values
 ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-0000000000ff','20000000-0000-0000-0000-0000000000ff','Race',now()+interval '1 day',now()+interval '1 day 4 hours',12,1,'published');
SQL
book() { $P -qtA -c "begin; set local role authenticated; set local request.jwt.claim.sub='$1'; select book_shift('40000000-0000-0000-0000-000000000001'), pg_sleep(0.5); commit;" | head -1; }
book 00000000-0000-0000-0000-0000000000f1 > /tmp/r1 & book 00000000-0000-0000-0000-0000000000f2 > /tmp/r2 & wait
res=$(cat /tmp/r1 /tmp/r2 | cut -d'|' -f1 | sort | tr '\n' ' ')
echo "results: $res"
[ "$res" = "confirmed waitlist " ] && echo "PASS race: one confirmed, one waitlisted" || { echo FAIL; exit 1; }
