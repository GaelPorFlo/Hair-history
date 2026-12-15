-- Hair History · 06_limpieza_version_anterior.sql   (OPCIONAL)
-- Borra lo que usaba la versión de prueba anterior (tabla "clients" y su política de fotos).
-- Solo ejecútalo si ya no necesitas esos clientes de ejemplo.
-- Después, en Storage, puedes borrar a mano el bucket viejo "photos" (vacíalo y elimínalo).

drop policy if exists "own photos" on storage.objects;
drop table if exists public.clients;
