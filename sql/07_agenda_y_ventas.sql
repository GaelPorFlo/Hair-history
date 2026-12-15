-- Hair History · 07_agenda_y_ventas.sql
-- Agenda de citas y cobros (ventas).
--
-- Reglas:
--   · Citas: todo el equipo activo del salón ve la agenda completa (así se evita
--     encimar citas). Puede agendar cualquiera. Edita o cancela una cita la
--     administradora, la estilista asignada o quien la agendó.
--   · Ventas (cobros): el precio de cada visita vive en una tabla APARTE para que sea
--     privado. La administradora ve todas las ventas del salón; una estilista ve
--     únicamente las suyas. Esto lo decide la base de datos, no la pantalla.
--   · La venta siempre queda a nombre de quien atendió la visita (lo fija el servidor).
--
-- Se ejecuta DESPUÉS de 01–06. Es seguro correrlo más de una vez.

-- ---------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------

create table if not exists public.hairhistory_citas (
  id text primary key,
  salon_id uuid not null references public.hairhistory_salones(id) on delete cascade,
  cliente_id text not null references public.hairhistory_clientes(id) on delete cascade,
  estilista_id uuid references auth.users(id) on delete set null,
  estilista_nombre text not null default '',
  inicio timestamptz not null,
  duracion_min integer not null default 60 check (duracion_min between 5 and 720),
  servicio text not null default '',
  notas text not null default '',
  estado text not null default 'agendada'
    check (estado in ('agendada', 'atendida', 'cancelada', 'no_asistio')),
  visita_id text references public.hairhistory_visitas(id) on delete set null,
  creado_por uuid references auth.users(id) on delete set null,
  creado_por_nombre text not null default '',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists hairhistory_citas_salon_inicio_idx on public.hairhistory_citas (salon_id, inicio);
create index if not exists hairhistory_citas_cliente_idx on public.hairhistory_citas (cliente_id);
create index if not exists hairhistory_citas_estilista_idx on public.hairhistory_citas (estilista_id);

-- Una venta por visita. "fecha", "servicio" y "estilista_id" se copian de la visita.
create table if not exists public.hairhistory_ventas (
  visita_id text primary key references public.hairhistory_visitas(id) on delete cascade,
  salon_id uuid not null references public.hairhistory_salones(id) on delete cascade,
  estilista_id uuid references auth.users(id) on delete set null,
  fecha date not null,
  servicio text not null default '',
  monto numeric(10, 2) not null check (monto >= 0 and monto <= 1000000),
  metodo text not null default 'efectivo'
    check (metodo in ('efectivo', 'tarjeta', 'transferencia')),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists hairhistory_ventas_salon_fecha_idx on public.hairhistory_ventas (salon_id, fecha);
create index if not exists hairhistory_ventas_estilista_idx on public.hairhistory_ventas (estilista_id);

alter table public.hairhistory_citas enable row level security;
alter table public.hairhistory_ventas enable row level security;

-- ---------------------------------------------------------------
-- Triggers (el servidor fija quién es quién)
-- ---------------------------------------------------------------

create or replace function public.hairhistory_tg_citas()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_nombre text;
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
    new.creado_por := auth.uid();
    new.creado_por_nombre := coalesce(
      (select s.nombre from public.hairhistory_staff s where s.user_id = auth.uid()), '');
    new.creado_en := now();
  else
    new.salon_id := old.salon_id;
    new.cliente_id := old.cliente_id;
    new.creado_por := old.creado_por;
    new.creado_por_nombre := old.creado_por_nombre;
    new.creado_en := old.creado_en;
  end if;

  -- La estilista asignada debe estar activa en el mismo salón (solo se revisa si cambia).
  if new.estilista_id is not null
     and (tg_op = 'INSERT' or new.estilista_id is distinct from old.estilista_id) then
    select s.nombre into v_nombre
    from public.hairhistory_staff s
    where s.user_id = new.estilista_id and s.salon_id = new.salon_id and s.activo;
    if not found then
      raise exception 'Esa estilista no está activa en tu salón';
    end if;
    new.estilista_nombre := v_nombre;
  end if;

  -- Si se enlaza una visita, debe ser de la misma clienta y del mismo salón.
  if new.visita_id is not null
     and (tg_op = 'INSERT' or new.visita_id is distinct from old.visita_id) then
    if not exists (
      select 1 from public.hairhistory_visitas v
      where v.id = new.visita_id and v.cliente_id = new.cliente_id and v.salon_id = new.salon_id
    ) then
      raise exception 'Esa visita no corresponde a esta clienta';
    end if;
  end if;

  new.actualizado_en := now();
  return new;
end;
$$;

drop trigger if exists hairhistory_tg_citas on public.hairhistory_citas;
create trigger hairhistory_tg_citas
before insert or update on public.hairhistory_citas
for each row execute function public.hairhistory_tg_citas();

create or replace function public.hairhistory_tg_ventas()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v record;
begin
  if tg_op = 'UPDATE' then
    new.visita_id := old.visita_id;   -- la venta no se puede mover a otra visita
  end if;
  select vi.salon_id, vi.estilista_id, vi.fecha, coalesce(vi.datos ->> 'svc', '') as svc
    into v
  from public.hairhistory_visitas vi
  where vi.id = new.visita_id;
  if not found then
    raise exception 'La visita no existe';
  end if;
  if v.salon_id is distinct from public.hairhistory_mi_salon() then
    raise exception 'Esa visita no es de tu salón';
  end if;

  if tg_op = 'UPDATE' then
    new.creado_en := old.creado_en;
  else
    new.creado_en := now();
  end if;
  new.salon_id := v.salon_id;
  new.estilista_id := v.estilista_id;   -- la venta es de quien atendió
  new.fecha := v.fecha;
  new.servicio := v.svc;
  new.actualizado_en := now();
  return new;
end;
$$;

drop trigger if exists hairhistory_tg_ventas on public.hairhistory_ventas;
create trigger hairhistory_tg_ventas
before insert or update on public.hairhistory_ventas
for each row execute function public.hairhistory_tg_ventas();

-- Si se cambia la fecha o el servicio de una visita, la venta se mantiene al día.
create or replace function public.hairhistory_tg_visita_sync_venta()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.fecha is distinct from old.fecha
     or (new.datos ->> 'svc') is distinct from (old.datos ->> 'svc') then
    update public.hairhistory_ventas
       set fecha = new.fecha,
           servicio = coalesce(new.datos ->> 'svc', ''),
           actualizado_en = now()
     where visita_id = new.id;
  end if;
  return null;
end;
$$;

drop trigger if exists hairhistory_tg_visita_sync_venta on public.hairhistory_visitas;
create trigger hairhistory_tg_visita_sync_venta
after update on public.hairhistory_visitas
for each row execute function public.hairhistory_tg_visita_sync_venta();

-- ---------------------------------------------------------------
-- Permisos y políticas
-- ---------------------------------------------------------------

revoke all on public.hairhistory_citas from anon;
revoke all on public.hairhistory_ventas from anon;
grant select, insert, update, delete on public.hairhistory_citas to authenticated;
grant select, insert, update, delete on public.hairhistory_ventas to authenticated;

-- Citas
drop policy if exists hairhistory_citas_ver on public.hairhistory_citas;
create policy hairhistory_citas_ver on public.hairhistory_citas
  for select to authenticated
  using (salon_id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_citas_crear on public.hairhistory_citas;
create policy hairhistory_citas_crear on public.hairhistory_citas
  for insert to authenticated
  with check (salon_id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_citas_editar on public.hairhistory_citas;
create policy hairhistory_citas_editar on public.hairhistory_citas
  for update to authenticated
  using (salon_id = public.hairhistory_mi_salon()
         and (public.hairhistory_soy_admin() or estilista_id = auth.uid() or creado_por = auth.uid()))
  with check (salon_id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_citas_borrar on public.hairhistory_citas;
create policy hairhistory_citas_borrar on public.hairhistory_citas
  for delete to authenticated
  using (salon_id = public.hairhistory_mi_salon()
         and (public.hairhistory_soy_admin() or estilista_id = auth.uid() or creado_por = auth.uid()));

-- Ventas: administradora = todas las del salón; estilista = solo las suyas.
drop policy if exists hairhistory_ventas_ver on public.hairhistory_ventas;
create policy hairhistory_ventas_ver on public.hairhistory_ventas
  for select to authenticated
  using (salon_id = public.hairhistory_mi_salon()
         and (public.hairhistory_soy_admin() or estilista_id = auth.uid()));

drop policy if exists hairhistory_ventas_crear on public.hairhistory_ventas;
create policy hairhistory_ventas_crear on public.hairhistory_ventas
  for insert to authenticated
  with check (salon_id = public.hairhistory_mi_salon()
              and (public.hairhistory_soy_admin() or estilista_id = auth.uid()));

drop policy if exists hairhistory_ventas_editar on public.hairhistory_ventas;
create policy hairhistory_ventas_editar on public.hairhistory_ventas
  for update to authenticated
  using (salon_id = public.hairhistory_mi_salon()
         and (public.hairhistory_soy_admin() or estilista_id = auth.uid()))
  with check (salon_id = public.hairhistory_mi_salon()
              and (public.hairhistory_soy_admin() or estilista_id = auth.uid()));

drop policy if exists hairhistory_ventas_borrar on public.hairhistory_ventas;
create policy hairhistory_ventas_borrar on public.hairhistory_ventas
  for delete to authenticated
  using (salon_id = public.hairhistory_mi_salon()
         and (public.hairhistory_soy_admin() or estilista_id = auth.uid()));

-- Que la API vea las tablas nuevas de inmediato
notify pgrst, 'reload schema';
