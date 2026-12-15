-- Hair History · 08_clientes_y_reservas.sql
-- Cuentas de CLIENTE y reservas en línea.
--
-- Cómo funciona:
--   · Una clienta crea su cuenta desde la app (correo + contraseña) y elige su estética.
--   · Desde casa pide una cita (estilista, servicio, día y hora). Eso crea una SOLICITUD:
--     todavía no es una cita. La estética la acepta (se convierte en cita de la agenda)
--     o la rechaza con un mensaje.
--   · La clienta NO tiene acceso a ninguna tabla. Solo puede llamar a unas pocas
--     funciones que le devuelven lo suyo: sus citas, los horarios ocupados (sin nombres)
--     y los nombres de las estilistas. No ve clientes, historial, fotos, fórmulas ni cobros.
--   · Las solicitudes solo las ve el equipo del salón (la administradora todas; una
--     estilista las que son para ella o "sin preferencia").
--
-- IMPORTANTE: para que las clientas puedan crear su cuenta hay que ACTIVAR los registros
-- en Supabase (Authentication → Sign In / Providers → "Allow new users to sign up").
-- Es seguro porque una cuenta nueva no pertenece a ningún salón y por eso las políticas
-- de las demás tablas no le dejan ver nada. Recomendado: dejar activa la confirmación
-- de correo ("Confirm email").
--
-- Se ejecuta DESPUÉS de 01–07. Es seguro correrlo más de una vez.

-- ---------------------------------------------------------------
-- Configuración de reservas por salón
-- ---------------------------------------------------------------
alter table public.hairhistory_salones
  add column if not exists reservas_activas boolean not null default true,
  add column if not exists hora_abre smallint not null default 9 check (hora_abre between 0 and 23),
  add column if not exists hora_cierra smallint not null default 20 check (hora_cierra between 1 and 24),
  add column if not exists dias_abierto smallint[] not null default '{1,2,3,4,5,6}'
    check (dias_abierto <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  add column if not exists zona text not null default 'America/Mexico_City';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'hairhistory_salones_horario_chk') then
    alter table public.hairhistory_salones
      add constraint hairhistory_salones_horario_chk check (hora_cierra > hora_abre);
  end if;
end $$;

-- La administradora puede editar estos campos (la política de UPDATE ya exige ser admin).
grant update (nombre, reservas_activas, hora_abre, hora_cierra, dias_abierto) on public.hairhistory_salones to authenticated;

-- ---------------------------------------------------------------
-- Cuentas de cliente
-- ---------------------------------------------------------------
create table if not exists public.hairhistory_cuentas (
  user_id uuid primary key references auth.users(id) on delete cascade,
  salon_id uuid not null references public.hairhistory_salones(id) on delete cascade,
  nombre text not null check (length(btrim(nombre)) between 1 and 60),
  telefono text not null check (length(btrim(telefono)) between 7 and 20),
  creado_en timestamptz not null default now()
);
create index if not exists hairhistory_cuentas_salon_idx on public.hairhistory_cuentas (salon_id);
alter table public.hairhistory_cuentas enable row level security;

-- Cada cuenta ve solo su propia fila. Nadie escribe directo: se usan las funciones de abajo.
grant select on public.hairhistory_cuentas to authenticated;
drop policy if exists hairhistory_cuentas_ver on public.hairhistory_cuentas;
create policy hairhistory_cuentas_ver on public.hairhistory_cuentas
  for select to authenticated using (user_id = auth.uid());

-- Una clienta del salón puede quedar enlazada a una cuenta (la enlaza el equipo al aceptar).
alter table public.hairhistory_clientes
  add column if not exists cuenta_user_id uuid references auth.users(id) on delete set null;
create index if not exists hairhistory_clientes_cuenta_idx on public.hairhistory_clientes (cuenta_user_id);

-- Nadie puede enlazar cuentas editando la tabla: solo la función de aceptar (marca el
-- enlace con una bandera local a la transacción).
create or replace function public.hairhistory_tg_clientes_cuenta()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.cuenta_user_id := null;
  elsif coalesce(current_setting('hairhistory.vinculo', true), '0') <> '1' then
    new.cuenta_user_id := old.cuenta_user_id;
  end if;
  return new;
end;
$$;
drop trigger if exists hairhistory_tg_clientes_cuenta on public.hairhistory_clientes;
create trigger hairhistory_tg_clientes_cuenta
before insert or update on public.hairhistory_clientes
for each row execute function public.hairhistory_tg_clientes_cuenta();

-- ---------------------------------------------------------------
-- Solicitudes de cita
-- ---------------------------------------------------------------
create table if not exists public.hairhistory_solicitudes (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.hairhistory_salones(id) on delete cascade,
  cuenta_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  telefono text not null,
  estilista_id uuid references auth.users(id) on delete set null,   -- null = sin preferencia
  estilista_nombre text not null default '',
  servicio text not null check (length(btrim(servicio)) between 1 and 80),
  duracion_min integer not null default 60 check (duracion_min between 15 and 240),
  inicio timestamptz not null,
  notas text not null default '' check (length(notas) <= 300),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aceptada', 'rechazada', 'cancelada')),
  respuesta text not null default '' check (length(respuesta) <= 300),
  cita_id text references public.hairhistory_citas(id) on delete set null,
  resuelta_por uuid references auth.users(id) on delete set null,
  resuelta_por_nombre text not null default '',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists hairhistory_solicitudes_salon_idx on public.hairhistory_solicitudes (salon_id, estado, inicio);
create index if not exists hairhistory_solicitudes_cuenta_idx on public.hairhistory_solicitudes (cuenta_id);
alter table public.hairhistory_solicitudes enable row level security;

-- El equipo las ve; las clientas NO leen la tabla (usan hairhistory_cliente_mis_citas).
-- Escribir solo se puede con las funciones.
grant select on public.hairhistory_solicitudes to authenticated;
drop policy if exists hairhistory_solicitudes_ver on public.hairhistory_solicitudes;
create policy hairhistory_solicitudes_ver on public.hairhistory_solicitudes
  for select to authenticated
  using (
    salon_id = public.hairhistory_mi_salon()
    and (public.hairhistory_soy_admin() or estilista_id is null or estilista_id = auth.uid())
  );

-- ---------------------------------------------------------------
-- Ayudas internas (no se exponen)
-- ---------------------------------------------------------------

-- ¿La estilista está libre en ese horario? (ninguna cita agendada que se encime)
create or replace function public.hairhistory_estilista_libre(p_salon uuid, p_estilista uuid, p_inicio timestamptz, p_dur integer)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.hairhistory_citas c
    where c.salon_id = p_salon and c.estilista_id = p_estilista and c.estado = 'agendada'
      and c.inicio < p_inicio + make_interval(mins => p_dur)
      and c.inicio + make_interval(mins => c.duracion_min) > p_inicio
  )
$$;

-- ---------------------------------------------------------------
-- Funciones públicas / de la clienta
-- ---------------------------------------------------------------

-- Estéticas que reciben reservas (se muestran al crear la cuenta; no requiere sesión).
create or replace function public.hairhistory_salones_reservas()
returns table (id uuid, nombre text)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.nombre from public.hairhistory_salones s
  where s.reservas_activas order by s.nombre
$$;

-- Crea (o actualiza nombre y teléfono de) la cuenta de cliente de quien tiene sesión.
create or replace function public.hairhistory_registrar_cuenta(p_salon uuid, p_nombre text, p_telefono text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_tel text := btrim(coalesce(p_telefono, ''));
  v_actual uuid;
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión';
  end if;
  if exists (select 1 from public.hairhistory_staff s where s.user_id = auth.uid()) then
    raise exception 'Esta cuenta es del equipo de una estética, no de una clienta';
  end if;
  if v_nombre = '' or length(v_nombre) > 60 then
    raise exception 'Escribe tu nombre (máximo 60 letras)';
  end if;
  if length(regexp_replace(v_tel, '\D', '', 'g')) not between 7 and 15 or length(v_tel) > 20 then
    raise exception 'Escribe un teléfono válido';
  end if;
  select c.salon_id into v_actual from public.hairhistory_cuentas c where c.user_id = auth.uid();
  if v_actual is not null and v_actual is distinct from p_salon then
    raise exception 'Tu cuenta ya pertenece a otra estética';
  end if;
  if v_actual is null and not exists (
    select 1 from public.hairhistory_salones s where s.id = p_salon and s.reservas_activas
  ) then
    raise exception 'Esa estética no está recibiendo reservas en línea';
  end if;
  insert into public.hairhistory_cuentas (user_id, salon_id, nombre, telefono)
  values (auth.uid(), p_salon, v_nombre, v_tel)
  on conflict (user_id) do update set nombre = excluded.nombre, telefono = excluded.telefono;
end;
$$;

-- Mi cuenta de cliente y la configuración de reservas de mi estética.
create or replace function public.hairhistory_mi_cuenta()
returns table (nombre text, telefono text, salon_id uuid, salon_nombre text,
               reservas_activas boolean, hora_abre smallint, hora_cierra smallint,
               dias_abierto smallint[], zona text)
language sql stable security definer set search_path = ''
as $$
  select c.nombre, c.telefono, c.salon_id, s.nombre, s.reservas_activas, s.hora_abre,
         s.hora_cierra, s.dias_abierto, s.zona
  from public.hairhistory_cuentas c
  join public.hairhistory_salones s on s.id = c.salon_id
  where c.user_id = auth.uid()
$$;

-- Estilistas de mi estética (solo nombres) para elegir con quién agendar.
create or replace function public.hairhistory_cliente_estilistas()
returns table (user_id uuid, nombre text)
language sql stable security definer set search_path = ''
as $$
  select s.user_id, s.nombre
  from public.hairhistory_staff s
  join public.hairhistory_cuentas c on c.salon_id = s.salon_id and c.user_id = auth.uid()
  where s.activo
  order by s.creado_en
$$;

-- Horarios ocupados (sin nombres ni datos) para mostrar solo los libres.
create or replace function public.hairhistory_cliente_ocupado(p_desde date, p_hasta date)
returns table (estilista_id uuid, inicio timestamptz, fin timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_salon uuid;
  v_zona text;
begin
  select c.salon_id, s.zona into v_salon, v_zona
  from public.hairhistory_cuentas c join public.hairhistory_salones s on s.id = c.salon_id
  where c.user_id = auth.uid();
  if v_salon is null then
    raise exception 'Primero crea tu cuenta de cliente';
  end if;
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 62 then
    raise exception 'Rango de fechas inválido';
  end if;
  return query
    select c.estilista_id, c.inicio, c.inicio + make_interval(mins => c.duracion_min)
    from public.hairhistory_citas c
    where c.salon_id = v_salon and c.estado = 'agendada' and c.estilista_id is not null
      and c.inicio >= (p_desde::timestamp at time zone v_zona)
      and c.inicio < ((p_hasta + 1)::timestamp at time zone v_zona);
end;
$$;

-- Pedir una cita. Crea una SOLICITUD pendiente; la estética decide.
create or replace function public.hairhistory_cliente_solicitar(
  p_estilista uuid, p_servicio text, p_inicio timestamptz, p_duracion integer, p_notas text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_c public.hairhistory_cuentas;
  v_s public.hairhistory_salones;
  v_serv text := btrim(coalesce(p_servicio, ''));
  v_notas text := btrim(coalesce(p_notas, ''));
  v_local timestamp;
  v_ini integer;
  v_nom text := '';
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión';
  end if;
  select * into v_c from public.hairhistory_cuentas where user_id = auth.uid();
  if not found then
    raise exception 'Primero crea tu cuenta de cliente';
  end if;
  select * into v_s from public.hairhistory_salones where id = v_c.salon_id;
  if not v_s.reservas_activas then
    raise exception 'Esta estética no está recibiendo reservas en línea por ahora';
  end if;
  if v_serv = '' or length(v_serv) > 80 then
    raise exception 'Elige el servicio';
  end if;
  if length(v_notas) > 300 then
    raise exception 'Las notas pueden tener máximo 300 letras';
  end if;
  if p_duracion is null or p_duracion not between 15 and 240 then
    raise exception 'Duración inválida';
  end if;
  if p_inicio is null or p_inicio < now() + interval '2 hours' then
    raise exception 'Elige un horario con al menos 2 horas de anticipación';
  end if;
  if p_inicio > now() + interval '60 days' then
    raise exception 'Solo puedes agendar con 60 días de anticipación';
  end if;

  v_local := p_inicio at time zone v_s.zona;
  v_ini := extract(hour from v_local)::integer * 60 + extract(minute from v_local)::integer;
  if extract(minute from v_local)::integer % 15 <> 0 then
    raise exception 'Horario inválido';
  end if;
  if not (extract(isodow from v_local)::smallint = any (v_s.dias_abierto)) then
    raise exception 'La estética no abre ese día';
  end if;
  if v_ini < v_s.hora_abre * 60 or v_ini + p_duracion > v_s.hora_cierra * 60 then
    raise exception 'Ese horario está fuera del horario de la estética';
  end if;

  if (select count(*) from public.hairhistory_solicitudes q
      where q.cuenta_id = auth.uid() and q.estado = 'pendiente') >= 3 then
    raise exception 'Ya tienes 3 solicitudes esperando respuesta. Espera a que la estética las confirme.';
  end if;
  if exists (
    select 1 from public.hairhistory_solicitudes q
    left join public.hairhistory_citas ci on ci.id = q.cita_id
    where q.cuenta_id = auth.uid()
      and (q.estado = 'pendiente' or (q.estado = 'aceptada' and ci.estado = 'agendada'))
      and coalesce(ci.inicio, q.inicio) < p_inicio + make_interval(mins => p_duracion)
      and coalesce(ci.inicio, q.inicio) + make_interval(mins => coalesce(ci.duracion_min, q.duracion_min)) > p_inicio
  ) then
    raise exception 'Ya tienes una cita o solicitud en ese horario';
  end if;

  if p_estilista is not null then
    select s.nombre into v_nom from public.hairhistory_staff s
    where s.user_id = p_estilista and s.salon_id = v_c.salon_id and s.activo;
    if not found then
      raise exception 'Esa estilista no está disponible';
    end if;
    if not public.hairhistory_estilista_libre(v_c.salon_id, p_estilista, p_inicio, p_duracion) then
      raise exception 'Ese horario ya se ocupó. Elige otro.';
    end if;
  else
    if not exists (
      select 1 from public.hairhistory_staff s
      where s.salon_id = v_c.salon_id and s.activo
        and public.hairhistory_estilista_libre(v_c.salon_id, s.user_id, p_inicio, p_duracion)
    ) then
      raise exception 'Ese horario ya se ocupó. Elige otro.';
    end if;
  end if;

  insert into public.hairhistory_solicitudes
    (salon_id, cuenta_id, nombre, telefono, estilista_id, estilista_nombre, servicio, duracion_min, inicio, notas)
  values
    (v_c.salon_id, auth.uid(), v_c.nombre, v_c.telefono, p_estilista, v_nom, v_serv, p_duracion, p_inicio, v_notas)
  returning id into v_id;
  return v_id;
end;
$$;

-- Mis citas y solicitudes: lo único que ve una clienta. Estados: pendiente, confirmada,
-- rechazada, cancelada, atendida, no_asistio. No incluye notas internas del equipo.
create or replace function public.hairhistory_cliente_mis_citas()
returns table (id text, estado text, inicio timestamptz, duracion_min integer, servicio text,
               estilista_nombre text, notas text, respuesta text, creado_en timestamptz)
language sql stable security definer set search_path = ''
as $$
  (
    select q.id::text,
           case
             when q.cita_id is not null then case c.estado when 'agendada' then 'confirmada' else c.estado end
             when q.estado = 'aceptada' then 'cancelada'
             else q.estado
           end,
           coalesce(c.inicio, q.inicio),
           coalesce(c.duracion_min, q.duracion_min),
           coalesce(c.servicio, q.servicio),
           case when q.estilista_id is null and c.id is null then 'Sin preferencia'
                else coalesce(c.estilista_nombre, q.estilista_nombre) end,
           q.notas, q.respuesta, q.creado_en
    from public.hairhistory_solicitudes q
    left join public.hairhistory_citas c on c.id = q.cita_id
    where q.cuenta_id = auth.uid()
  )
  union all
  (
    select c.id,
           case c.estado when 'agendada' then 'confirmada' else c.estado end,
           c.inicio, c.duracion_min, c.servicio, c.estilista_nombre, ''::text, ''::text, c.creado_en
    from public.hairhistory_citas c
    join public.hairhistory_clientes k on k.id = c.cliente_id
    where k.cuenta_user_id = auth.uid()
      and not exists (select 1 from public.hairhistory_solicitudes q where q.cita_id = c.id)
  )
  order by 3 desc
  limit 100
$$;

-- Cancelar una solicitud o una cita mía (hasta 2 horas antes).
create or replace function public.hairhistory_cliente_cancelar(p_id text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_q public.hairhistory_solicitudes;
  v_sid uuid;
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión';
  end if;
  begin
    v_sid := p_id::uuid;
  exception when others then
    v_sid := null;
  end;
  if v_sid is not null then
    select * into v_q from public.hairhistory_solicitudes where id = v_sid and cuenta_id = auth.uid() for update;
    if found then
      if v_q.estado = 'pendiente' then
        update public.hairhistory_solicitudes set estado = 'cancelada', actualizado_en = now() where id = v_q.id;
        return;
      elsif v_q.estado = 'aceptada' and v_q.cita_id is not null then
        update public.hairhistory_citas set estado = 'cancelada'
        where id = v_q.cita_id and estado = 'agendada' and inicio > now() + interval '2 hours';
        if not found then
          raise exception 'Con menos de 2 horas de anticipación ya no se puede cancelar desde la app. Llama a la estética.';
        end if;
        return;
      else
        raise exception 'Esta solicitud ya no se puede cancelar';
      end if;
    end if;
  end if;
  update public.hairhistory_citas c set estado = 'cancelada'
  from public.hairhistory_clientes k
  where c.id = p_id and k.id = c.cliente_id and k.cuenta_user_id = auth.uid()
    and c.estado = 'agendada' and c.inicio > now() + interval '2 hours';
  if not found then
    if exists (
      select 1 from public.hairhistory_citas c
      join public.hairhistory_clientes k on k.id = c.cliente_id
      where c.id = p_id and k.cuenta_user_id = auth.uid() and c.estado = 'agendada' and c.inicio > now()
    ) then
      raise exception 'Con menos de 2 horas de anticipación ya no se puede cancelar desde la app. Llama a la estética.';
    end if;
    raise exception 'No se puede cancelar esta cita desde la app. Llama a la estética.';
  end if;
end;
$$;

-- Cambiar mi nombre y teléfono de cliente.
create or replace function public.hairhistory_cliente_actualizar(p_nombre text, p_telefono text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_salon uuid;
begin
  select c.salon_id into v_salon from public.hairhistory_cuentas c where c.user_id = auth.uid();
  if v_salon is null then
    raise exception 'Primero crea tu cuenta de cliente';
  end if;
  perform public.hairhistory_registrar_cuenta(v_salon, p_nombre, p_telefono);
end;
$$;

-- ---------------------------------------------------------------
-- Funciones del equipo: aceptar o rechazar una solicitud
-- ---------------------------------------------------------------

-- Acepta: la convierte en una cita de la agenda. Puede cambiar estilista, hora, duración
-- y servicio. Enlaza a la clienta con su expediente (existente o nuevo). Devuelve el id de la cita.
create or replace function public.hairhistory_aceptar_solicitud(
  p_id uuid, p_cliente text, p_estilista uuid, p_inicio timestamptz,
  p_duracion integer, p_servicio text, p_respuesta text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_salon uuid := public.hairhistory_mi_salon();
  v_s public.hairhistory_solicitudes;
  v_cid text;
  v_cita text := gen_random_uuid()::text;
  v_email text;
  v_serv text := btrim(coalesce(p_servicio, ''));
  v_resp text := btrim(coalesce(p_respuesta, ''));
  v_quien text;
begin
  if v_uid is null or v_salon is null then
    raise exception 'Solo el equipo de la estética puede hacer esto';
  end if;
  select * into v_s from public.hairhistory_solicitudes where id = p_id and salon_id = v_salon for update;
  if not found then
    raise exception 'No encontramos esa solicitud';
  end if;
  if v_s.estado <> 'pendiente' then
    raise exception 'Esta solicitud ya fue atendida';
  end if;
  if not (public.hairhistory_soy_admin() or v_s.estilista_id is null or v_s.estilista_id = v_uid) then
    raise exception 'Esta solicitud es para otra estilista';
  end if;
  if v_serv = '' or length(v_serv) > 80 then
    raise exception 'Elige el servicio';
  end if;
  if length(v_resp) > 300 then
    raise exception 'El mensaje puede tener máximo 300 letras';
  end if;
  if p_inicio is null or p_duracion is null then
    raise exception 'Falta la fecha, la hora o la duración';
  end if;
  if not exists (select 1 from public.hairhistory_staff s
                 where s.user_id = p_estilista and s.salon_id = v_salon and s.activo) then
    raise exception 'Esa estilista no está activa en tu salón';
  end if;

  if p_cliente is null then
    select k.id into v_cid from public.hairhistory_clientes k
    where k.salon_id = v_salon and k.cuenta_user_id = v_s.cuenta_id limit 1;
    if v_cid is null then
      select u.email::text into v_email from auth.users u where u.id = v_s.cuenta_id;
      v_cid := gen_random_uuid()::text;
      insert into public.hairhistory_clientes (id, datos) values (v_cid, jsonb_build_object(
        'name', v_s.nombre, 'phone', v_s.telefono, 'email', coalesce(v_email, ''), 'bday', '',
        'notes', '', 'avatar', '', 'hair', '{}'::jsonb,
        'pref', jsonb_build_object('allergies', '', 'instructions', ''),
        'reg', to_char(now() at time zone (select s.zona from public.hairhistory_salones s where s.id = v_salon), 'YYYY-MM-DD')));
    end if;
  else
    select k.id into v_cid from public.hairhistory_clientes k where k.id = p_cliente and k.salon_id = v_salon;
    if v_cid is null then
      raise exception 'Esa clienta no existe en tu salón';
    end if;
    if exists (select 1 from public.hairhistory_clientes k
               where k.id = v_cid and k.cuenta_user_id is not null and k.cuenta_user_id <> v_s.cuenta_id) then
      raise exception 'Esa clienta ya está enlazada con otra cuenta';
    end if;
    if exists (select 1 from public.hairhistory_clientes k
               where k.salon_id = v_salon and k.cuenta_user_id = v_s.cuenta_id and k.id <> v_cid) then
      raise exception 'Esa cuenta ya está enlazada con otra clienta de tu salón';
    end if;
  end if;

  perform set_config('hairhistory.vinculo', '1', true);
  update public.hairhistory_clientes set cuenta_user_id = v_s.cuenta_id
  where id = v_cid and cuenta_user_id is null;
  perform set_config('hairhistory.vinculo', '0', true);

  insert into public.hairhistory_citas (id, cliente_id, estilista_id, inicio, duracion_min, servicio, notas, estado)
  values (v_cita, v_cid, p_estilista, p_inicio, p_duracion, v_serv,
          case when v_s.notas <> '' then 'Pedido por la clienta: ' || v_s.notas else '' end, 'agendada');

  select s.nombre into v_quien from public.hairhistory_staff s where s.user_id = v_uid;
  update public.hairhistory_solicitudes
  set estado = 'aceptada', cita_id = v_cita, respuesta = v_resp, resuelta_por = v_uid,
      resuelta_por_nombre = coalesce(v_quien, ''), actualizado_en = now()
  where id = v_s.id;
  return v_cita;
end;
$$;

create or replace function public.hairhistory_rechazar_solicitud(p_id uuid, p_respuesta text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_salon uuid := public.hairhistory_mi_salon();
  v_s public.hairhistory_solicitudes;
  v_resp text := btrim(coalesce(p_respuesta, ''));
begin
  if v_uid is null or v_salon is null then
    raise exception 'Solo el equipo de la estética puede hacer esto';
  end if;
  select * into v_s from public.hairhistory_solicitudes where id = p_id and salon_id = v_salon for update;
  if not found then
    raise exception 'No encontramos esa solicitud';
  end if;
  if v_s.estado <> 'pendiente' then
    raise exception 'Esta solicitud ya fue atendida';
  end if;
  if not (public.hairhistory_soy_admin() or v_s.estilista_id is null or v_s.estilista_id = v_uid) then
    raise exception 'Esta solicitud es para otra estilista';
  end if;
  if length(v_resp) > 300 then
    raise exception 'El mensaje puede tener máximo 300 letras';
  end if;
  update public.hairhistory_solicitudes
  set estado = 'rechazada', respuesta = v_resp, resuelta_por = v_uid,
      resuelta_por_nombre = coalesce((select s.nombre from public.hairhistory_staff s where s.user_id = v_uid), ''),
      actualizado_en = now()
  where id = v_s.id;
end;
$$;

-- ---------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------
revoke all on function public.hairhistory_tg_clientes_cuenta() from public, anon, authenticated;
revoke all on function public.hairhistory_estilista_libre(uuid, uuid, timestamptz, integer) from public, anon, authenticated;
revoke all on function public.hairhistory_salones_reservas() from public, anon;
revoke all on function public.hairhistory_registrar_cuenta(uuid, text, text) from public, anon;
revoke all on function public.hairhistory_mi_cuenta() from public, anon;
revoke all on function public.hairhistory_cliente_estilistas() from public, anon;
revoke all on function public.hairhistory_cliente_ocupado(date, date) from public, anon;
revoke all on function public.hairhistory_cliente_solicitar(uuid, text, timestamptz, integer, text) from public, anon;
revoke all on function public.hairhistory_cliente_mis_citas() from public, anon;
revoke all on function public.hairhistory_cliente_cancelar(text) from public, anon;
revoke all on function public.hairhistory_cliente_actualizar(text, text) from public, anon;
revoke all on function public.hairhistory_aceptar_solicitud(uuid, text, uuid, timestamptz, integer, text, text) from public, anon;
revoke all on function public.hairhistory_rechazar_solicitud(uuid, text) from public, anon;

-- Lista pública de estéticas con reservas (para elegir al crear la cuenta)
grant execute on function public.hairhistory_salones_reservas() to anon, authenticated;
grant execute on function public.hairhistory_registrar_cuenta(uuid, text, text) to authenticated;
grant execute on function public.hairhistory_mi_cuenta() to authenticated;
grant execute on function public.hairhistory_cliente_estilistas() to authenticated;
grant execute on function public.hairhistory_cliente_ocupado(date, date) to authenticated;
grant execute on function public.hairhistory_cliente_solicitar(uuid, text, timestamptz, integer, text) to authenticated;
grant execute on function public.hairhistory_cliente_mis_citas() to authenticated;
grant execute on function public.hairhistory_cliente_cancelar(text) to authenticated;
grant execute on function public.hairhistory_cliente_actualizar(text, text) to authenticated;
grant execute on function public.hairhistory_aceptar_solicitud(uuid, text, uuid, timestamptz, integer, text, text) to authenticated;
grant execute on function public.hairhistory_rechazar_solicitud(uuid, text) to authenticated;

notify pgrst, 'reload schema';
