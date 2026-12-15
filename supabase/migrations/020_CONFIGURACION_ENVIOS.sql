begin;
-- Aplicar después de 019_COBERTURA_AMBA.sql.
-- Mantener las tarifas existentes y el mínimo actual (50.000 por defecto).
-- El trigger version_envios invalida las cotizaciones emitidas previamente.
update public.config_envios set gratis_desde=coalesce(gratis_desde,50000) where id=true;
alter table public.config_envios alter column gratis_desde set default 50000,
 alter column gratis_desde set not null;

-- El importe debe ser positivo y representable como dinero.
do $$
begin
 if not exists (select 1 from pg_catalog.pg_constraint
  where conrelid='public.config_envios'::regclass and conname='config_envios_gratis_desde_valido') then
  alter table public.config_envios add constraint config_envios_gratis_desde_valido
   check (gratis_desde between 0.01 and 9999999999.99);
 end if;
end $$;

-- Lectura autenticada únicamente del mínimo promocional. No se expone la
-- configuración privada ni se cambia la política RLS de config_envios.
create or replace function public.minimo_envio_gratis()
returns numeric language sql stable security definer set search_path='' as $$
 select gratis_desde from public.config_envios where id=true
$$;
revoke all on function public.minimo_envio_gratis() from public,anon,authenticated;
grant execute on function public.minimo_envio_gratis() to authenticated;

-- La misma fórmula recibe el mínimo tomado del registro de configuración
-- tanto al cotizar como al confirmar el pedido.
create or replace function public.calcular_costo_envio_amba(
 p_metodo text, p_zona text, p_subtotal numeric, p_base numeric,
 p_por_km numeric, p_distancia_m integer, p_gratis_desde numeric
) returns numeric
language plpgsql immutable security invoker set search_path='' as $$
begin
 if p_metodo='retiro' then return 0; end if;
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

create or replace function public.crear_pedido(p_items jsonb,p_solicitud uuid,p_cotizacion uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare u public.usuarios%rowtype; x record; i jsonb; q integer; t numeric(14,2):=0; detalles jsonb:='[]'; pid uuid; cot public.cotizaciones_envio%rowtype; cfg public.config_envios%rowtype; envio numeric;
begin
 select * into u from public.usuarios where id=auth.uid();
 if not found or u.es_administrador is distinct from false then raise exception 'Acceso no permitido'; end if;
 if nullif(trim(u.telefono),'') is null then raise exception 'Datos de entrega incompletos'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u.id::text,0));
 select id into pid from public.pedidos where cliente_id=u.id and solicitud=p_solicitud;
 if found then return pid; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 200 then raise exception 'Carrito inválido'; end if;
 for i in select value from jsonb_array_elements(p_items) loop
 q:=(i->>'cantidad')::integer;
 if q is null or q not between 1 and 99 then raise exception 'Cantidad inválida'; end if;
 select p.id,v.nombre,c.corte,r.peso,public.precio_vigente(p.id,r.precio) as precio into x from public.productos p join public.vegetales v on v.id=p.vegetal_id join public.vegetal_cortes c on c.id=p.corte_id join public.vegetal_precios r on r.id=p.precio_id where p.id=(i->>'id')::uuid and p.activo and v.activo;
 if not found then raise exception 'Producto no disponible'; end if;
 if x.precio is distinct from (i->>'precio')::numeric then raise exception 'Precio actualizado'; end if;
 t:=t+x.precio*q;
 detalles:=detalles||jsonb_build_array(jsonb_build_object('producto_id',x.id,'nombre',x.nombre,'corte',x.corte,'peso',x.peso,'precio',x.precio,'cantidad',q));
 end loop;
 select * into cot from public.cotizaciones_envio where id=p_cotizacion and cliente_id=u.id and vence>now() and usado=false for update;
 if not found then raise exception 'Cotización vencida o inválida'; end if;
 select * into cfg from public.config_envios where id=true for share;
 if not found or cot.version is distinct from cfg.version or not public.envio_disponible(cfg,cot.metodo) then raise exception 'Configuración de envío modificada'; end if;
 -- Las cotizaciones anteriores no tenían una clasificación geográfica.
 if cot.metodo='envio' and (
     cot.zona_envio is null or cot.municipio_envio is null
     or cot.destino_lat is null or cot.destino_lng is null
 ) then raise exception 'Cotización vencida o inválida'; end if;
 envio:=public.calcular_costo_envio_amba(cot.metodo,cot.zona_envio,t,cfg.base,cfg.por_km,cot.distancia_m,cfg.gratis_desde);
 if envio<>cot.precio then raise exception 'Cotización modificada'; end if;
 update public.cotizaciones_envio set usado=true where id=cot.id;
 insert into public.pedidos(cliente_id,nombre,email,telefono,direccion,total,solicitud,subtotal_productos,costo_envio,metodo_entrega,distancia_m,destino_lat,destino_lng,zona_envio,municipio_envio) values(u.id,u.nombre||' '||u.apellido,u.email,u.telefono,cot.direccion,t+envio,p_solicitud,t,envio,cot.metodo,cot.distancia_m,cot.destino_lat,cot.destino_lng,cot.zona_envio,cot.municipio_envio) returning id into pid;
 insert into public.pedido_detalles(pedido_id,producto_id,nombre,corte,peso,precio,cantidad) select pid,d.producto_id,d.nombre,d.corte,d.peso,d.precio,d.cantidad from jsonb_to_recordset(detalles) as d(producto_id uuid,nombre text,corte text,peso integer,precio numeric,cantidad integer);
 return pid;
end $$;
revoke all on function public.crear_pedido(jsonb,uuid,uuid) from public,anon;
grant execute on function public.crear_pedido(jsonb,uuid,uuid) to authenticated;
-- Evitar que una versión anterior de la Edge Function utilice el mínimo fijo.
drop function if exists public.calcular_costo_envio_amba(text,text,numeric,numeric,numeric,integer);
commit;
notify pgrst, 'reload schema';
