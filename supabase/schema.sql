-- Ejecuta todo este archivo en Supabase > SQL Editor > New query > Run.
-- Después crea el usuario en Authentication > Users y agrega su UUID en app_admins.

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(trim(nombre)) between 3 and 80),
  monto numeric(10,2) not null check (monto >= 1 and monto <= 10000),
  mensaje text check (char_length(mensaje) <= 240),
  comprobante_path text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','verificada','rechazada')),
  created_at timestamptz not null default now()
);

-- Lista explícita de administradores: estar autenticado NO basta para administrar.
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
grant select on public.app_admins to authenticated;
drop policy if exists "admin consulta su propio acceso" on public.app_admins;
create policy "admin consulta su propio acceso" on public.app_admins
  for select to authenticated using (user_id = auth.uid());

alter table public.donations enable row level security;
grant insert on public.donations to anon;
grant select, update, delete on public.donations to authenticated;
drop policy if exists "publico registra" on public.donations;
create policy "publico registra" on public.donations
  for insert to anon with check (estado = 'pendiente');

drop policy if exists "admin lee" on public.donations;
create policy "admin lee" on public.donations for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
drop policy if exists "admin actualiza" on public.donations;
create policy "admin actualiza" on public.donations for update to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));
drop policy if exists "admin borra" on public.donations;
create policy "admin borra" on public.donations for delete to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = auth.uid()));

-- Vista pública: únicamente donaciones verificadas y campos no sensibles.
create or replace view public.muro as
  select id, nombre, monto, mensaje, created_at
  from public.donations where estado = 'verificada';
grant select on public.muro to anon, authenticated;

-- Comprobantes privados: imágenes hasta 5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprobantes', 'comprobantes', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = false, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "publico sube comprobante" on storage.objects;
create policy "publico sube comprobante" on storage.objects
  for insert to anon with check (
    bucket_id = 'comprobantes'
    and name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
  );
drop policy if exists "admin ve comprobantes" on storage.objects;
create policy "admin ve comprobantes" on storage.objects
  for select to authenticated using (
    bucket_id = 'comprobantes'
    and exists (select 1 from public.app_admins a where a.user_id = auth.uid())
  );

-- IMPORTANTE: tras crear el usuario administrador en Authentication > Users,
-- copia su UUID y ejecuta:
-- insert into public.app_admins (user_id) values ('UUID-DEL-USUARIO');
