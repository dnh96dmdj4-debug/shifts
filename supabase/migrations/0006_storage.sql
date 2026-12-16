-- Storage buckets and policies.
-- agency-logos is public so the agency picker can show logos before sign-in.
-- worker-photos and payslips are private and always accessed via signed URLs.

-- Supabase provides these objects. The guarded definitions allow local PGlite tests.
create schema if not exists storage;

create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit integer,
  allowed_mime_types text[]
);

create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null,
  name text not null
);

do $$
begin
  if not exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'storage' and p.proname = 'foldername'
  ) then
    create function storage.foldername(object_name text)
    returns text[]
    language sql
    immutable
    as $fn$
      select case
        when object_name is null or object_name = '' then array[]::text[]
        else (string_to_array(object_name, '/'))[1:greatest(array_length(string_to_array(object_name, '/'), 1) - 1, 0)]
      end
    $fn$;
  end if;
end
$$;

alter table storage.objects enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('agency-logos', 'agency-logos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('worker-photos', 'worker-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('payslips', 'payslips', false, 5242880, array['application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists agency_logos_public_read on storage.objects;
create policy agency_logos_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'agency-logos');

drop policy if exists worker_photos_admin_write on storage.objects;
create policy worker_photos_admin_write on storage.objects
  for all to authenticated
  using (
    bucket_id = 'worker-photos'
    and public.current_role() = 'admin'
    and (storage.foldername(name))[1] = public.current_agency_id()::text
  )
  with check (
    bucket_id = 'worker-photos'
    and public.current_role() = 'admin'
    and (storage.foldername(name))[1] = public.current_agency_id()::text
  );

drop policy if exists worker_photos_self_read on storage.objects;
create policy worker_photos_self_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'worker-photos'
    and public.current_role() = 'worker'
    and (storage.foldername(name))[1] = public.current_agency_id()::text
    and (storage.foldername(name))[2] = public.current_user_id()::text
  );

drop policy if exists payslips_admin_write on storage.objects;
create policy payslips_admin_write on storage.objects
  for all to authenticated
  using (
    bucket_id = 'payslips'
    and public.current_role() = 'admin'
    and (storage.foldername(name))[1] = public.current_agency_id()::text
  )
  with check (
    bucket_id = 'payslips'
    and public.current_role() = 'admin'
    and (storage.foldername(name))[1] = public.current_agency_id()::text
  );

drop policy if exists payslips_worker_read on storage.objects;
create policy payslips_worker_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payslips'
    and public.current_role() = 'worker'
    and (storage.foldername(name))[1] = public.current_agency_id()::text
    and (storage.foldername(name))[2] = public.current_user_id()::text
  );
