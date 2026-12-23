-- Ejecutar una sola vez, después de 020_CONFIGURACION_ENVIOS.sql.
-- No elimina productos, variantes, precios ni pedidos existentes.
begin;

alter table public.vegetal_precios
  add column unidad_presentacion text not null default 'gramos',
  add column valor_presentacion integer,
  add column activo boolean not null default true;
alter table public.pedido_detalles
  add column unidad_presentacion text not null default 'gramos',
  add column valor_presentacion integer;

update public.vegetal_precios set valor_presentacion=peso;
update public.pedido_detalles set valor_presentacion=peso;

-- Algunas instalaciones limitaban peso a los tamaños originales. Reemplazar
-- sólo los CHECK exclusivos de peso por una restricción de presentación coherente.
do $$
declare r record;
begin
 for r in
   select c.conrelid::regclass as tabla,c.conname
   from pg_catalog.pg_constraint c
   join pg_catalog.pg_attribute a on a.attrelid=c.conrelid and a.attname='peso'
   where c.contype='c' and c.conrelid in ('public.vegetal_precios'::regclass,'public.pedido_detalles'::regclass)
     and c.conkey=array[a.attnum]::smallint[]
 loop
   execute format('alter table %s drop constraint %I',r.tabla,r.conname);
 end loop;
end $$;

alter table public.vegetal_precios
  alter column peso drop not null,
  alter column valor_presentacion set not null,
  add constraint vegetal_precios_presentacion_valida check (
    (unidad_presentacion='gramos' and peso is not null and peso=valor_presentacion and valor_presentacion>0)
    or (unidad_presentacion='personas' and peso is null and valor_presentacion between 1 and 1000)
  ),
  add constraint vegetal_precios_presentacion_unica unique (vegetal_id,unidad_presentacion,valor_presentacion);

alter table public.pedido_detalles
  alter column peso drop not null,
  alter column valor_presentacion set not null,
  add constraint pedido_detalles_presentacion_valida check (
    (unidad_presentacion='gramos' and peso is not null and peso=valor_presentacion and valor_presentacion>0)
    or (unidad_presentacion='personas' and peso is null and valor_presentacion between 1 and 1000)
  );

-- Los clientes sólo consultan precios utilizables. Las políticas de
-- administrador permanecen como estaban; éste puede consultar históricos.
drop policy if exists catalogo_lectura on public.vegetal_precios;
create policy catalogo_lectura on public.vegetal_precios for select to authenticated
 using (activo and exists(select 1 from public.vegetales v where v.id=vegetal_id and v.activo));

create or replace function public.guardar_catalogo_presentaciones(
 p_id uuid,p_nombre text,p_activo boolean,p_categoria text,p_ingredientes text,
 p_cortes jsonb,p_unidad text,p_presentaciones jsonb
) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid; c jsonb; p jsonb; val integer; importe numeric;
begin
 if not coalesce(public.es_admin(),false) then raise exception 'Acceso no permitido'; end if;
 if p_nombre is null or length(trim(p_nombre)) not between 2 and 80 or p_activo is null
   or p_categoria is null or p_categoria not in ('vegetal','mix')
   or p_unidad is null or p_unidad not in ('gramos','personas')
   then raise exception 'Datos de producto inválidos'; end if;
 if p_categoria='mix' and nullif(trim(p_ingredientes),'') is null then raise exception 'Completá los ingredientes'; end if;
 if jsonb_typeof(p_cortes) is distinct from 'array' or jsonb_typeof(p_presentaciones) is distinct from 'array'
   then raise exception 'Completá cortes y presentaciones'; end if;
 if jsonb_array_length(p_cortes) not between 1 and 50 or jsonb_array_length(p_presentaciones) not between 1 and 50
   then raise exception 'Cantidad de presentaciones o cortes inválida'; end if;
 if p_categoria='mix' and (jsonb_array_length(p_cortes)<>1 or (p_cortes->0->>'corte') is distinct from 'Mix')
   then raise exception 'Corte de mezcla inválido'; end if;
 for c in select value from jsonb_array_elements(p_cortes) loop
   if coalesce(length(trim(c->>'corte')),0) not between 1 and 80 then raise exception 'Corte inválido'; end if;
 end loop;
 for p in select value from jsonb_array_elements(p_presentaciones) loop
   if jsonb_typeof(p->'valor') is distinct from 'number' or jsonb_typeof(p->'precio') is distinct from 'number'
      or (p->>'valor') !~ '^[0-9]+$' then raise exception 'Presentación inválida'; end if;
   val:=(p->>'valor')::integer;
   importe:=(p->>'precio')::numeric;
   if val not between 1 and (case when p_unidad='personas' then 1000 else 1000000 end)
     or importe not between 0.01 and 99999999.99 or importe<>round(importe,2)
     then raise exception 'Presentación o precio inválido'; end if;
 end loop;
 if (select count(distinct (value->>'valor')::integer) from jsonb_array_elements(p_presentaciones))<>jsonb_array_length(p_presentaciones)
   then raise exception 'Hay presentaciones repetidas'; end if;
 if exists(select 1 from public.vegetales where lower(trim(nombre))=lower(trim(p_nombre)) and id is distinct from p_id)
   then raise exception 'Ya existe un producto con ese nombre'; end if;
 if p_id is null then
   insert into public.vegetales(nombre,activo,categoria,ingredientes)
     values(trim(p_nombre),p_activo,p_categoria,case when p_categoria='mix' then trim(p_ingredientes) else '' end) returning id into v_id;
 else
   -- Permite serializar cambios del catálogo y la actualización masiva.
   update public.vegetales set nombre=trim(p_nombre),activo=p_activo,
     ingredientes=case when p_categoria='mix' then trim(p_ingredientes) else '' end
     where id=p_id and categoria=p_categoria returning id into v_id;
   if not found then raise exception 'No encontramos el producto'; end if;
 end if;
 for c in select value from jsonb_array_elements(p_cortes) loop
   insert into public.vegetal_cortes(vegetal_id,corte,imagen) values(v_id,trim(c->>'corte'),c->>'imagen')
     on conflict(vegetal_id,corte) do update set imagen=excluded.imagen;
 end loop;
 update public.vegetal_precios set activo=false where vegetal_id=v_id;
 for p in select value from jsonb_array_elements(p_presentaciones) loop
   val:=(p->>'valor')::integer;
   insert into public.vegetal_precios(vegetal_id,peso,unidad_presentacion,valor_presentacion,precio,activo)
     values(v_id,case when p_unidad='gramos' then val else null end,p_unidad,val,(p->>'precio')::numeric,true)
     on conflict(vegetal_id,unidad_presentacion,valor_presentacion) do update set precio=excluded.precio,activo=true;
 end loop;
 update public.productos set activo=false where vegetal_id=v_id;
 insert into public.productos(vegetal_id,corte_id,precio_id,activo)
   select v_id,vc.id,vp.id,true
   from public.vegetal_cortes vc join public.vegetal_precios vp on vp.vegetal_id=vc.vegetal_id
   where vc.vegetal_id=v_id and vp.activo and vc.corte in(select trim(value->>'corte') from jsonb_array_elements(p_cortes))
   on conflict(corte_id,precio_id) do update set activo=true;
 -- Las ofertas anteriores de variantes retiradas no se reactivan por accidente.
 update public.ofertas o set activo=false where o.activo and exists(
   select 1 from public.productos prod where prod.id=o.producto_id and prod.vegetal_id=v_id and not prod.activo);
 return v_id;
end $$;
revoke all on function public.guardar_catalogo_presentaciones(uuid,text,boolean,text,text,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.guardar_catalogo_presentaciones(uuid,text,boolean,text,text,jsonb,text,jsonb) to authenticated;
-- Los RPC antiguos no contemplan las presentaciones retiradas. Deshabilitarlos.
revoke execute on function public.guardar_producto(uuid,text,boolean,jsonb,jsonb) from public,anon,authenticated;
revoke execute on function public.guardar_mix(uuid,text,boolean,jsonb,jsonb,text) from public,anon,authenticated;

create or replace function public.actualizar_precios(p_ids uuid[],p_porcentaje numeric,p_importe numeric,p_redondeo integer,p_esperados jsonb)
returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 if not coalesce(public.es_admin(),false) then raise exception 'Acceso no permitido'; end if;
 if p_redondeo is null or p_redondeo not in (1,10,50,100,500) or p_ids is null or cardinality(p_ids)=0
   or p_porcentaje is null or p_importe is null then raise exception 'Selección inválida'; end if;
 perform 1 from public.vegetales where id=any(p_ids) order by id for update;
 perform 1 from public.vegetal_precios where vegetal_id=any(p_ids) and activo for update;
 if (select coalesce(jsonb_object_agg(id::text,precio),'{}'::jsonb) from public.vegetal_precios where vegetal_id=any(p_ids) and activo)
   is distinct from p_esperados then raise exception 'Los precios cambiaron. Actualizá la vista previa'; end if;
 if exists(select 1 from public.vegetal_precios where vegetal_id=any(p_ids) and activo
   and round((precio*(1+p_porcentaje/100)+p_importe)/p_redondeo)*p_redondeo not between 0.01 and 99999999.99)
   then raise exception 'Precio inválido'; end if;
 update public.vegetal_precios set precio=round((precio*(1+p_porcentaje/100)+p_importe)/p_redondeo)*p_redondeo
   where vegetal_id=any(p_ids) and activo;
 get diagnostics n=row_count; return n;
end $$;
revoke all on function public.actualizar_precios(uuid[],numeric,numeric,integer,jsonb) from public,anon,authenticated;
grant execute on function public.actualizar_precios(uuid[],numeric,numeric,integer,jsonb) to authenticated;

-- Conservar todas las reglas de envío de 020 y copiar la presentación desde el servidor.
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
 select p.id,v.nombre,c.corte,r.peso,r.unidad_presentacion,r.valor_presentacion,public.precio_vigente(p.id,r.precio) as precio into x from public.productos p join public.vegetales v on v.id=p.vegetal_id join public.vegetal_cortes c on c.id=p.corte_id join public.vegetal_precios r on r.id=p.precio_id where p.id=(i->>'id')::uuid and p.activo and v.activo and r.activo;
 if not found then raise exception 'Producto no disponible'; end if;
 if x.precio is distinct from (i->>'precio')::numeric then raise exception 'Precio actualizado'; end if;
 t:=t+x.precio*q;
 detalles:=detalles||jsonb_build_array(jsonb_build_object('producto_id',x.id,'nombre',x.nombre,'corte',x.corte,'peso',x.peso,'unidad_presentacion',x.unidad_presentacion,'valor_presentacion',x.valor_presentacion,'precio',x.precio,'cantidad',q));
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
 insert into public.pedido_detalles(pedido_id,producto_id,nombre,corte,peso,unidad_presentacion,valor_presentacion,precio,cantidad) select pid,d.producto_id,d.nombre,d.corte,d.peso,d.unidad_presentacion,d.valor_presentacion,d.precio,d.cantidad from jsonb_to_recordset(detalles) as d(producto_id uuid,nombre text,corte text,peso integer,unidad_presentacion text,valor_presentacion integer,precio numeric,cantidad integer);
 return pid;
end $$;
revoke all on function public.crear_pedido(jsonb,uuid,uuid) from public,anon;
grant execute on function public.crear_pedido(jsonb,uuid,uuid) to authenticated;
commit;
notify pgrst, 'reload schema';
