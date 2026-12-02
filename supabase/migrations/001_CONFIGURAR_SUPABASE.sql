-- Ejecutar en Supabase > SQL Editor si todavía no creaste la tabla usuarios.
create table if not exists public.usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  apellido text not null,
  email text not null unique,
  direccion text,
  telefono text,
  es_administrador boolean not null default false,
  constraint datos_cliente_obligatorios check (
    es_administrador = true or (direccion is not null and telefono is not null)
  )
);

-- Si ya tenías la tabla anterior, agrega los campos que faltaban.
alter table public.usuarios add column if not exists email text;
alter table public.usuarios add column if not exists telefono text;

-- Completa emails existentes desde Auth antes de aplicar NOT NULL.
update public.usuarios u
set email = a.email
from auth.users a
where a.id = u.id and (u.email is null or u.email = '');

-- Si existen perfiles sin email en Auth, revisarlos antes de ejecutar esta línea.
alter table public.usuarios alter column email set not null;
create unique index if not exists usuarios_email_unique on public.usuarios(email);

alter table public.usuarios enable row level security;

create or replace function public.es_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.usuarios
    where id = (select auth.uid()) and es_administrador = true
  );
$$;

drop policy if exists "Consultar perfiles propios o como administrador" on public.usuarios;
create policy "Consultar perfiles propios o como administrador"
on public.usuarios for select to authenticated
using (id = (select auth.uid()) or (select public.es_admin()));

create or replace function public.crear_perfil_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.usuarios (id, nombre, apellido, email, direccion, telefono, es_administrador)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre', ''),
    coalesce(new.raw_user_meta_data ->> 'apellido', ''),
    new.email,
    nullif(new.raw_user_meta_data ->> 'direccion', ''),
    nullif(new.raw_user_meta_data ->> 'telefono', ''),
    false
  );
  return new;
end;
$$;

drop trigger if exists al_registrar_usuario on auth.users;
create trigger al_registrar_usuario
after insert on auth.users
for each row execute procedure public.crear_perfil_usuario();

-- Primer administrador:
-- 1) Registrá tu cuenta desde la app y confirmá el email si Supabase lo solicita.
-- 2) Buscá tu UUID en Authentication > Users.
-- 3) Reemplazá UUID_AQUI y ejecutá:
-- update public.usuarios set es_administrador = true where id = 'UUID_AQUI';
