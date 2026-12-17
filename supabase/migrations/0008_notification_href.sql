-- Optional in-app destination for notifications. Only relative Rota paths are allowed.
alter table public.notifications
  add column if not exists href text;

alter table public.notifications
  add constraint notifications_href_relative check (href is null or href ~ '^/');
