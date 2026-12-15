-- Hair History · 01_esquema.sql
-- Tablas con prefijo hairhistory_ y RLS activado.
-- Las funciones van en 02, las políticas en 03, el almacenamiento de fotos en 04.
-- Ejecutar en orden en el SQL Editor de Supabase. No editar este archivo después:
-- los cambios futuros van en un archivo nuevo.

-- Salón (una estética). Cada usuario pertenece a un salón.
create table if not exists public.hairhistory_salones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null default 'Mi estética',
  creado_en timestamptz not null default now()
);

-- Equipo: quién puede entrar al salón y con qué rol.
create table if not exists public.hairhistory_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  salon_id uuid not null references public.hairhistory_salones(id) on delete cascade,
  nombre text not null,
  rol text not null default 'estilista' check (rol in ('admin', 'estilista')),
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create index if not exists hairhistory_staff_salon_idx on public.hairhistory_staff (salon_id);

-- Clientes del salón. "datos" guarda el perfil (nombre, teléfono, alergias, etc.).
create table if not exists public.hairhistory_clientes (
  id text primary key,
  salon_id uuid not null references public.hairhistory_salones(id) on delete cascade,
  creado_por uuid references auth.users(id) on delete set null,
  creado_por_nombre text,
  datos jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists hairhistory_clientes_salon_idx on public.hairhistory_clientes (salon_id);

-- Visitas. Cada una guarda quién atendió (estilista_id) y el nombre de ese momento.
create table if not exists public.hairhistory_visitas (
  id text primary key,
  salon_id uuid not null references public.hairhistory_salones(id) on delete cascade,
  cliente_id text not null references public.hairhistory_clientes(id) on delete cascade,
  estilista_id uuid references auth.users(id) on delete set null,
  estilista_nombre text,
  fecha date not null default current_date,
  datos jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index if not exists hairhistory_visitas_salon_idx on public.hairhistory_visitas (salon_id);
create index if not exists hairhistory_visitas_cliente_idx on public.hairhistory_visitas (cliente_id);
create index if not exists hairhistory_visitas_estilista_idx on public.hairhistory_visitas (estilista_id);

-- RLS activado en todas las tablas (sin políticas, nadie entra; las políticas van en 03).
alter table public.hairhistory_salones enable row level security;
alter table public.hairhistory_staff enable row level security;
alter table public.hairhistory_clientes enable row level security;
alter table public.hairhistory_visitas enable row level security;
