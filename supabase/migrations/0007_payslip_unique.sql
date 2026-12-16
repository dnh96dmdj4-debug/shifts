-- One payslip per worker and pay period.
-- Also covers the tenant id so identical periods cannot collide across agencies.

alter table public.payslips
  add constraint payslips_worker_period_unique
  unique (agency_id, worker_id, period_start, period_end);
