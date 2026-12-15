-- Hair History · 02_funciones.sql
-- Funciones de ayuda para las políticas, triggers que fijan quién hizo cada cosa,
-- y funciones que la app llama con sb.rpc(...) para acciones del equipo.

-- ---------------------------------------------------------------
-- Ayudas para las políticas
-- ---------------------------------------------------------------

-- Salón de la persona que hace la consulta (null si no tiene acceso o está desactivada).
create or replace function public.hairhistory_mi_salon()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select s.salon_id
  from public.hairhistory_staff s
  where s.user_id = auth.uid() and s.activo
  limit 1
$$;

create or replace function public.hairhistory_soy_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.hairhistory_staff s
    where s.user_id = auth.uid() and s.activo and s.rol = 'admin'
  )
$$;

-- Una estilista puede borrar una clienta si ella la registró y todas las visitas son suyas.
-- La administradora puede borrar cualquiera de su salón.
create or replace function public.hairhistory_puede_borrar_cliente(p_id text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.hairhistory_clientes c
    where c.id = p_id
      and c.salon_id = public.hairhistory_mi_salon()
      and (
        public.hairhistory_soy_admin()
        or (
          c.creado_por = auth.uid()
          and not exists (
            select 1 from public.hairhistory_visitas v
            where v.cliente_id = c.id and v.estilista_id is distinct from auth.uid()
          )
        )
      )
  )
$$;

-- ---------------------------------------------------------------
-- Triggers: el servidor decide quién creó o atendió, no la app
-- ---------------------------------------------------------------

create or replace function public.hairhistory_tg_clientes()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.salon_id := public.hairhistory_mi_salon();
    if new.salon_id is null then
      raise exception 'Tu cuenta no tiene acceso a un salón';
    end if;
    new.creado_por := auth.uid();
    new.creado_por_nombre := (select s.nombre from public.hairhistory_staff s where s.user_id = auth.uid());
    new.creado_en := now();
  else
    new.salon_id := old.salon_id;
    new.creado_por := old.creado_por;
    new.creado_por_nombre := old.creado_por_nombre;
    new.creado_en := old.creado_en;
  end if;
  new.actualizado_en := now();
  return new;
end;
$$;

drop trigger if exists hairhistory_tg_clientes on public.hairhistory_clientes;
create trigger hairhistory_tg_clientes
before insert or update on public.hairhistory_clientes
for each row execute function public.hairhistory_tg_clientes();

create or replace function public.hairhistory_tg_visitas()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.salon_id := public.hairhistory_mi_salon();
    if new.salon_id is null then
      raise exception 'Tu cuenta no tiene acceso a un salón';
    end if;
    if not exists (
      select 1 from public.hairhistory_clientes c
      where c.id = new.cliente_id and c.salon_id = new.salon_id
    ) then
      raise exception 'Esa clienta no existe en tu salón';
    end if;
    new.estilista_id := auth.uid();
    new.estilista_nombre := (select s.nombre from public.hairhistory_staff s where s.user_id = auth.uid());
    new.creado_en := now();
  else
    new.salon_id := old.salon_id;
    new.cliente_id := old.cliente_id;
    new.estilista_id := old.estilista_id;
    new.estilista_nombre := old.estilista_nombre;
    new.creado_en := old.creado_en;
  end if;
  new.actualizado_en := now();
  return new;
end;
$$;

drop trigger if exists hairhistory_tg_visitas on public.hairhistory_visitas;
create trigger hairhistory_tg_visitas
before insert or update on public.hairhistory_visitas
for each row execute function public.hairhistory_tg_visitas();

-- ---------------------------------------------------------------
-- Funciones del equipo (la app las llama con sb.rpc)
-- ---------------------------------------------------------------

-- Equipo con correos. Solo la administradora.
create or replace function public.hairhistory_equipo()
returns table (user_id uuid, nombre text, rol text, activo boolean, email text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not public.hairhistory_soy_admin() then
    raise exception 'Solo la administradora puede ver el equipo';
  end if;
  return query
    select s.user_id, s.nombre, s.rol, s.activo, u.email::text
    from public.hairhistory_staff s
    join auth.users u on u.id = s.user_id
    where s.salon_id = public.hairhistory_mi_salon()
    order by s.creado_en;
end;
$$;

-- Agrega una estilista. Su cuenta (correo y contraseña) ya debe existir en
-- Supabase: Authentication → Users → Add user.
create or replace function public.hairhistory_agregar_estilista(p_email text, p_nombre text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid;
  v_salon uuid := public.hairhistory_mi_salon();
  v_nombre text := btrim(coalesce(p_nombre, ''));
begin
  if auth.uid() is null or not public.hairhistory_soy_admin() then
    raise exception 'Solo la administradora puede agregar estilistas';
  end if;
  if v_nombre = '' or length(v_nombre) > 60 then
    raise exception 'Escribe un nombre (máximo 60 letras)';
  end if;
  select u.id into v_user
  from auth.users u
  where lower(u.email) = lower(btrim(coalesce(p_email, '')))
  limit 1;
  if v_user is null then
    raise exception 'Ese correo no tiene cuenta. Créala primero en Supabase (Authentication → Users → Add user).';
  end if;
  if exists (select 1 from public.hairhistory_staff s where s.user_id = v_user and s.salon_id <> v_salon) then
    raise exception 'Ese correo ya pertenece a otro salón';
  end if;
  insert into public.hairhistory_staff (user_id, salon_id, nombre, rol)
  values (v_user, v_salon, v_nombre, 'estilista')
  on conflict (user_id) do update set nombre = excluded.nombre, activo = true;
end;
$$;

-- Activa o desactiva a una estilista (pierde el acceso al instante, su historial se conserva).
create or replace function public.hairhistory_estado_estilista(p_user uuid, p_activo boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not public.hairhistory_soy_admin() then
    raise exception 'Solo la administradora puede cambiar esto';
  end if;
  if p_user = auth.uid() then
    raise exception 'No puedes desactivar tu propia cuenta';
  end if;
  update public.hairhistory_staff
  set activo = p_activo
  where user_id = p_user and salon_id = public.hairhistory_mi_salon();
  if not found then
    raise exception 'No encontramos a esa estilista';
  end if;
end;
$$;

-- Cada persona cambia su propio nombre.
create or replace function public.hairhistory_cambiar_mi_nombre(p_nombre text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_nombre text := btrim(coalesce(p_nombre, ''));
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión';
  end if;
  if v_nombre = '' or length(v_nombre) > 60 then
    raise exception 'Escribe un nombre (máximo 60 letras)';
  end if;
  update public.hairhistory_staff set nombre = v_nombre where user_id = auth.uid();
  if not found then
    raise exception 'Tu cuenta no tiene acceso a un salón';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Permisos de ejecución: solo usuarios con sesión (nunca anónimos)
-- ---------------------------------------------------------------
revoke all on function public.hairhistory_mi_salon() from public, anon;
revoke all on function public.hairhistory_soy_admin() from public, anon;
revoke all on function public.hairhistory_puede_borrar_cliente(text) from public, anon;
revoke all on function public.hairhistory_equipo() from public, anon;
revoke all on function public.hairhistory_agregar_estilista(text, text) from public, anon;
revoke all on function public.hairhistory_estado_estilista(uuid, boolean) from public, anon;
revoke all on function public.hairhistory_cambiar_mi_nombre(text) from public, anon;

grant execute on function public.hairhistory_mi_salon() to authenticated;
grant execute on function public.hairhistory_soy_admin() to authenticated;
grant execute on function public.hairhistory_puede_borrar_cliente(text) to authenticated;
grant execute on function public.hairhistory_equipo() to authenticated;
grant execute on function public.hairhistory_agregar_estilista(text, text) to authenticated;
grant execute on function public.hairhistory_estado_estilista(uuid, boolean) to authenticated;
grant execute on function public.hairhistory_cambiar_mi_nombre(text) to authenticated;
