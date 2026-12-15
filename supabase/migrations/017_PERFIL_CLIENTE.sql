begin;
alter table public.usuarios add column if not exists latitud double precision, add column if not exists longitud double precision, add column if not exists referencias text;
alter table public.usuarios drop constraint if exists datos_cliente_obligatorios;
alter table public.usuarios add constraint datos_cliente_obligatorios check (es_administrador or telefono is not null);
alter table public.usuarios add constraint perfil_coordenadas_validas check ((latitud is null and longitud is null) or (latitud is not null and longitud is not null and latitud between -90 and 90 and longitud between -180 and 180 and nullif(trim(direccion),'') is not null));
create or replace function public.actualizar_mi_perfil(p_nombre text,p_apellido text,p_telefono text,p_direccion text,p_lat double precision,p_lng double precision,p_referencias text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_nombre is null or p_apellido is null or length(trim(p_nombre)) not between 2 and 100 or length(trim(p_apellido)) not between 2 and 100 or p_telefono is null or p_telefono !~ '^\+549[0-9]{10}$' or length(coalesce(p_direccion,''))>500 or length(coalesce(p_referencias,''))>300 then raise exception 'Datos de perfil inválidos'; end if;
 update public.usuarios set nombre=trim(p_nombre),apellido=trim(p_apellido),telefono=p_telefono,direccion=nullif(trim(p_direccion),''),latitud=p_lat,longitud=p_lng,referencias=nullif(trim(p_referencias),'') where id=auth.uid() and es_administrador=false;
 if not found then raise exception 'Acceso no permitido'; end if;
end $$;
revoke all on function public.actualizar_mi_perfil(text,text,text,text,double precision,double precision,text) from public,anon;
grant execute on function public.actualizar_mi_perfil(text,text,text,text,double precision,double precision,text) to authenticated;
commit;
notify pgrst, 'reload schema';
