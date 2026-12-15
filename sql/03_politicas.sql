-- Hair History · 03_politicas.sql
-- Permisos de tablas y políticas RLS.
--
-- Reglas:
--   · Todo el equipo activo de un salón ve las clientas y visitas de ese salón.
--   · Cualquier estilista puede registrar clientas y editar sus datos.
--   · Cada visita queda a nombre de quien la creó (lo fija el servidor).
--   · Una estilista edita y borra solo SUS visitas; la administradora, todas.
--   · Borrar una clienta: la administradora siempre; una estilista solo si ella la
--     registró y todas las visitas son suyas (ver hairhistory_puede_borrar_cliente).
--   · Nadie ve datos de otro salón.

-- Permisos de tabla (la API solo entra con sesión iniciada)
grant select, update (nombre) on public.hairhistory_salones to authenticated;
grant select on public.hairhistory_staff to authenticated;
grant select, insert, update, delete on public.hairhistory_clientes to authenticated;
grant select, insert, update, delete on public.hairhistory_visitas to authenticated;

-- Salones
drop policy if exists hairhistory_salones_ver on public.hairhistory_salones;
create policy hairhistory_salones_ver on public.hairhistory_salones
  for select to authenticated
  using (id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_salones_editar on public.hairhistory_salones;
create policy hairhistory_salones_editar on public.hairhistory_salones
  for update to authenticated
  using (id = public.hairhistory_mi_salon() and public.hairhistory_soy_admin())
  with check (id = public.hairhistory_mi_salon());

-- Equipo (cada persona también ve su propia fila, aunque esté desactivada)
drop policy if exists hairhistory_staff_ver on public.hairhistory_staff;
create policy hairhistory_staff_ver on public.hairhistory_staff
  for select to authenticated
  using (salon_id = public.hairhistory_mi_salon() or user_id = auth.uid());

-- Clientes
drop policy if exists hairhistory_clientes_ver on public.hairhistory_clientes;
create policy hairhistory_clientes_ver on public.hairhistory_clientes
  for select to authenticated
  using (salon_id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_clientes_crear on public.hairhistory_clientes;
create policy hairhistory_clientes_crear on public.hairhistory_clientes
  for insert to authenticated
  with check (salon_id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_clientes_editar on public.hairhistory_clientes;
create policy hairhistory_clientes_editar on public.hairhistory_clientes
  for update to authenticated
  using (salon_id = public.hairhistory_mi_salon())
  with check (salon_id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_clientes_borrar on public.hairhistory_clientes;
create policy hairhistory_clientes_borrar on public.hairhistory_clientes
  for delete to authenticated
  using (public.hairhistory_puede_borrar_cliente(id));

-- Visitas
drop policy if exists hairhistory_visitas_ver on public.hairhistory_visitas;
create policy hairhistory_visitas_ver on public.hairhistory_visitas
  for select to authenticated
  using (salon_id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_visitas_crear on public.hairhistory_visitas;
create policy hairhistory_visitas_crear on public.hairhistory_visitas
  for insert to authenticated
  with check (salon_id = public.hairhistory_mi_salon() and estilista_id = auth.uid());

drop policy if exists hairhistory_visitas_editar on public.hairhistory_visitas;
create policy hairhistory_visitas_editar on public.hairhistory_visitas
  for update to authenticated
  using (salon_id = public.hairhistory_mi_salon()
         and (estilista_id = auth.uid() or public.hairhistory_soy_admin()))
  with check (salon_id = public.hairhistory_mi_salon());

drop policy if exists hairhistory_visitas_borrar on public.hairhistory_visitas;
create policy hairhistory_visitas_borrar on public.hairhistory_visitas
  for delete to authenticated
  using (salon_id = public.hairhistory_mi_salon()
         and (estilista_id = auth.uid() or public.hairhistory_soy_admin()));
