-- Aplicar después de 021_PRESENTACIONES_FLEXIBLES.sql; no eliminar datos.
begin;

-- Guardar una selección reproducible de Georef junto con el domicilio visible.
alter table public.usuarios add column if not exists domicilio_busqueda jsonb;

create or replace function public.domicilio_busqueda_valida(p jsonb)
returns boolean language sql immutable security invoker set search_path='' as $$
 select case when jsonb_typeof(p)='object' then coalesce(
   length(p::text)<=1000
   and (p - array['calle','numero','provincia','departamento','calle_id']::text[])='{}'::jsonb
   and jsonb_typeof(p->'calle')='string' and length(trim(p->>'calle')) between 2 and 150
   and jsonb_typeof(p->'numero')='string' and (p->>'numero')~'^[0-9]{1,6}$' and (p->>'numero') !~ '^0+$'
   and jsonb_typeof(p->'provincia')='string' and (p->>'provincia')~'^[0-9]{2}$'
   and jsonb_typeof(p->'departamento')='string' and ((p->>'departamento')~'^[0-9]{1,20}$' or (p->>'provincia'='02' and p->>'departamento'=''))
   and jsonb_typeof(p->'calle_id')='string' and (p->>'calle_id')~'^[0-9]{1,20}$',
 false) else false end
$$;
-- La función es un chequeo de formato, no una certificación de la ubicación.
-- Las cotizaciones vuelven a consultar Georef en el servidor.
alter table public.usuarios add constraint domicilio_busqueda_formato check (
 domicilio_busqueda is null or (nullif(trim(direccion),'') is not null and public.domicilio_busqueda_valida(domicilio_busqueda))
);

-- El alta pública guarda la dirección elegida incluso antes de confirmar el correo.
-- El alta por administrador continúa siendo compatible y jamás toma el rol de metadata.
create or replace function public.crear_perfil_usuario()
returns trigger language plpgsql security definer set search_path='' as $$
declare dir text; busqueda jsonb;
begin
 dir:=nullif(trim(left(new.raw_user_meta_data->>'direccion',500)),'');
 if dir is not null and public.domicilio_busqueda_valida(new.raw_user_meta_data->'domicilio_busqueda') then
   busqueda:=new.raw_user_meta_data->'domicilio_busqueda';
 end if;
 insert into public.usuarios(id,nombre,apellido,email,direccion,telefono,es_administrador,domicilio_busqueda,referencias)
 values(new.id,coalesce(new.raw_user_meta_data->>'nombre',''),coalesce(new.raw_user_meta_data->>'apellido',''),
   new.email,dir,nullif(new.raw_user_meta_data->>'telefono',''),false,busqueda,
   nullif(trim(left(new.raw_user_meta_data->>'referencias',300)),''));
 return new;
end $$;
revoke all on function public.crear_perfil_usuario() from public,anon,authenticated;

-- Invalida la selección al modificar manualmente el texto desde el ABM anterior.
create or replace function public.invalidar_domicilio_anterior()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.es_administrador or (new.direccion is distinct from old.direccion and new.domicilio_busqueda is not distinct from old.domicilio_busqueda) then
  new.domicilio_busqueda:=null;
 end if;
 return new;
end $$;
drop trigger if exists invalidar_domicilio_anterior on public.usuarios;
create trigger invalidar_domicilio_anterior before update on public.usuarios for each row execute function public.invalidar_domicilio_anterior();

-- Nuevo RPC de perfil sin coordenadas aportadas por el navegador.
create or replace function public.actualizar_mi_perfil(
 p_nombre text,p_apellido text,p_telefono text,p_direccion text,p_busqueda jsonb,p_referencias text
) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_nombre is null or p_apellido is null or length(trim(p_nombre)) not between 2 and 100
 or length(trim(p_apellido)) not between 2 and 100 or p_telefono is null or p_telefono !~ '^\+549[0-9]{10}$'
 or length(coalesce(p_direccion,''))>500 or length(coalesce(p_referencias,''))>300
 or (p_busqueda is not null and (nullif(trim(p_direccion),'') is null or not public.domicilio_busqueda_valida(p_busqueda)))
 then raise exception 'Datos de perfil inválidos'; end if;
 update public.usuarios set nombre=trim(p_nombre),apellido=trim(p_apellido),telefono=p_telefono,
 direccion=nullif(trim(p_direccion),''),domicilio_busqueda=p_busqueda,
 referencias=nullif(trim(p_referencias),''),
 latitud=case when direccion is distinct from nullif(trim(p_direccion),'') or domicilio_busqueda is distinct from p_busqueda then null else latitud end,
 longitud=case when direccion is distinct from nullif(trim(p_direccion),'') or domicilio_busqueda is distinct from p_busqueda then null else longitud end
 where id=auth.uid() and es_administrador=false;
 if not found then raise exception 'Acceso no permitido'; end if;
end $$;
revoke execute on function public.actualizar_mi_perfil(text,text,text,text,double precision,double precision,text) from public,anon,authenticated;
revoke all on function public.actualizar_mi_perfil(text,text,text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.actualizar_mi_perfil(text,text,text,text,jsonb,text) to authenticated;

-- La tarifa y las coordenadas de despacho siguen siendo necesarias para
-- cotizar kilómetros; se mantienen privadas, administrables por SQL Editor.
-- No se trata de un local ni se expone el origen al cliente.
revoke all on public.config_envios from public,anon,authenticated;
drop policy if exists config_admin on public.config_envios;
grant all on public.config_envios to service_role;
-- Invalidar todas las cotizaciones anteriores y deshabilitar el retiro.
update public.config_envios set retiro=false where id=true;
alter table public.cotizaciones_envio drop constraint if exists cotizaciones_envio_metodo_check;
alter table public.cotizaciones_envio add constraint cotizaciones_envio_metodo_check
 check(metodo in ('envio','retiro','coordinar'));

create or replace function public.envio_disponible(c public.config_envios,m text)
returns boolean language sql stable set search_path='' as $$
 select case m when 'envio' then c.habilitado when 'coordinar' then true else false end
$$;
-- Mantener la fórmula geográfica y el mínimo vigente de la migración 020.
-- Coordinar no promete envío gratuito: simplemente no se cobra envío en la app.
create or replace function public.calcular_costo_envio_amba(
 p_metodo text,p_zona text,p_subtotal numeric,p_base numeric,
 p_por_km numeric,p_distancia_m integer,p_gratis_desde numeric
) returns numeric language plpgsql immutable security invoker set search_path='' as $$
begin
 if p_metodo in ('coordinar','retiro') then return 0; end if;
 if p_metodo is distinct from 'envio' or p_zona is null or p_zona not in ('promocion','amba') then
  raise exception 'Fuera de cobertura';
 end if;
 if p_subtotal is null or p_subtotal<0 or p_base is null or p_base<0
  or p_por_km is null or p_por_km<0 or p_distancia_m is null or p_distancia_m<0
  or p_gratis_desde is null or p_gratis_desde not between 0.01 and 9999999999.99 then
  raise exception 'Datos de entrega incompletos';
 end if;
 if p_zona='promocion' and round(p_subtotal,2)>=p_gratis_desde then return 0; end if;
 return round(p_base+p_por_km*p_distancia_m/1000,2);
end $$;
revoke all on function public.calcular_costo_envio_amba(text,text,numeric,numeric,numeric,integer,numeric) from public,anon,authenticated;
grant execute on function public.calcular_costo_envio_amba(text,text,numeric,numeric,numeric,integer,numeric) to service_role;
-- crear_pedido (021) sigue comprobando cliente, vigencia, versión, precios,
-- disponibilidad, cobertura de envíos y costo real. Ahora acepta coordinar
-- gracias a envio_disponible; el método viene de la cotización del servidor.
commit;
notify pgrst,'reload schema';
