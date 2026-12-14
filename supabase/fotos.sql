begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cdf-publicas-fotos', 'cdf-publicas-fotos', true, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "cdf photos admin upload" on storage.objects;
create policy "cdf photos admin upload" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'cdf-publicas-fotos'
  and (storage.foldername(name))[1] = 'perfiles'
  and exists (
    select 1 from public.fiesta_admins a
    where a.user_id = (select auth.uid())
  )
);
commit;
