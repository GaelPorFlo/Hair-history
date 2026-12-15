-- Hair History · 04_storage.sql
-- Bucket privado para las fotos de las clientas (un bucket por app).
-- Las fotos se guardan en la carpeta del salón: <salon_id>/<archivo>.jpg
-- Todo el equipo del salón las ve y las sube; borrar: quien la subió o la administradora.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hairhistory-fotos', 'hairhistory-fotos', false, 5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists hairhistory_fotos_ver on storage.objects;
create policy hairhistory_fotos_ver on storage.objects
  for select to authenticated
  using (bucket_id = 'hairhistory-fotos'
         and (storage.foldername(name))[1] = public.hairhistory_mi_salon()::text);

drop policy if exists hairhistory_fotos_subir on storage.objects;
create policy hairhistory_fotos_subir on storage.objects
  for insert to authenticated
  with check (bucket_id = 'hairhistory-fotos'
              and (storage.foldername(name))[1] = public.hairhistory_mi_salon()::text);

drop policy if exists hairhistory_fotos_borrar on storage.objects;
create policy hairhistory_fotos_borrar on storage.objects
  for delete to authenticated
  using (bucket_id = 'hairhistory-fotos'
         and (storage.foldername(name))[1] = public.hairhistory_mi_salon()::text
         and (owner_id = auth.uid()::text or public.hairhistory_soy_admin()));
