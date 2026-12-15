-- Hair History · 05_primer_admin.sql
-- Se ejecuta UNA sola vez por salón, para dar de alta a la primera administradora.
-- 1) Antes crea su cuenta en Supabase: Authentication → Users → Add user
--    (correo y contraseña, con "Auto Confirm User" marcado).
-- 2) Copia este texto en el SQL Editor, cambia los tres valores de abajo y toca Run.
--    No guardes tu correo real en este archivo dentro de GitHub.

do $$
declare
  v_correo text := 'CAMBIA-ESTE-CORREO@ejemplo.com';  -- correo de la administradora
  v_nombre text := 'CAMBIA-TU-NOMBRE';                -- cómo la verá el equipo (ej. Ana)
  v_salon_nombre text := 'CAMBIA-NOMBRE-DEL-SALON';   -- ej. Estética Rosé
  v_user uuid;
  v_salon uuid;
begin
  select u.id into v_user from auth.users u where lower(u.email) = lower(btrim(v_correo)) limit 1;
  if v_user is null then
    raise exception 'No existe una cuenta con ese correo. Créala primero en Authentication → Users.';
  end if;
  if exists (select 1 from public.hairhistory_staff s where s.user_id = v_user) then
    raise exception 'Esa cuenta ya está dada de alta en un salón.';
  end if;
  insert into public.hairhistory_salones (nombre) values (v_salon_nombre) returning id into v_salon;
  insert into public.hairhistory_staff (user_id, salon_id, nombre, rol)
  values (v_user, v_salon, btrim(v_nombre), 'admin');
end;
$$;
