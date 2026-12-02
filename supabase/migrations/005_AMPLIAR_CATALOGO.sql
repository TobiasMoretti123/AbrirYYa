begin;
alter table public.vegetales add column if not exists categoria text not null default 'vegetal' check(categoria in ('vegetal','mix'));
alter table public.vegetales add column if not exists ingredientes text not null default '';
create table if not exists public.ofertas(id uuid primary key default gen_random_uuid(), producto_id uuid not null unique references public.productos(id), descuento numeric not null check(descuento>0 and descuento<100), activo boolean not null default true);
alter table public.ofertas enable row level security;
grant select,insert,update,delete on public.ofertas to authenticated;
drop policy if exists ofertas_admin on public.ofertas;
create policy ofertas_admin on public.ofertas for all to authenticated using(public.es_admin()) with check(public.es_admin());
drop policy if exists ofertas_lectura on public.ofertas;
create policy ofertas_lectura on public.ofertas for select to authenticated using(activo);
create or replace function public.precio_vigente(pid uuid, base numeric) returns numeric language sql stable security invoker set search_path='' as $$ select coalesce((select round(base*(1-descuento/100),2) from public.ofertas where producto_id=pid and activo),base) $$;
create or replace function public.guardar_mix(p_id uuid,p_nombre text,p_activo boolean,p_cortes jsonb,p_precios jsonb,p_ingredientes text)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_id uuid; c jsonb; p jsonb;
begin
 if not coalesce(public.es_admin(),false) then raise exception 'Solo un administrador puede realizar esta acción'; end if;
 if p_nombre is null or length(trim(p_nombre)) not between 2 and 80 or p_activo is null then raise exception 'Ingresá un nombre válido'; end if;
 if jsonb_typeof(p_cortes) is distinct from 'array' or jsonb_typeof(p_precios) is distinct from 'array' then raise exception 'Completá los cortes y precios'; end if;
 if jsonb_array_length(p_cortes)=0 or jsonb_array_length(p_precios)<>3 then raise exception 'Completá los cortes y los tres precios'; end if;
 if (select count(distinct (value->>'peso')::integer) from jsonb_array_elements(p_precios))<>3 then raise exception 'Completá los tres pesos'; end if;
 if exists(select 1 from public.vegetales where lower(trim(nombre))=lower(trim(p_nombre)) and id is distinct from p_id) then raise exception 'Ya existe un producto con ese nombre'; end if;
 if p_id is null then insert into public.vegetales(nombre,activo,categoria,ingredientes) values(trim(p_nombre),p_activo,'mix',p_ingredientes) returning id into v_id;
 else update public.vegetales set nombre=trim(p_nombre),activo=p_activo,ingredientes=p_ingredientes where id=p_id and categoria='mix' returning id into v_id;
 if not found then raise exception 'No encontramos el producto'; end if; end if;
 for c in select value from jsonb_array_elements(p_cortes) loop
 if coalesce(length(trim(c->>'corte')),0)=0 then raise exception 'Ingresá un corte válido'; end if;
 insert into public.vegetal_cortes(vegetal_id,corte,imagen) values(v_id,trim(c->>'corte'),c->>'imagen') on conflict(vegetal_id,corte) do update set imagen=excluded.imagen;
 end loop;
 for p in select value from jsonb_array_elements(p_precios) loop
 insert into public.vegetal_precios(vegetal_id,peso,precio) values(v_id,(p->>'peso')::integer,(p->>'precio')::numeric) on conflict(vegetal_id,peso) do update set precio=excluded.precio;
 end loop;
 update public.productos set activo=false where vegetal_id=v_id;
 insert into public.productos(vegetal_id,corte_id,precio_id,activo)
 select v_id,vc.id,vp.id,true from public.vegetal_cortes vc join public.vegetal_precios vp on vp.vegetal_id=vc.vegetal_id where vc.vegetal_id=v_id and vc.corte in(select trim(value->>'corte') from jsonb_array_elements(p_cortes))
 on conflict(corte_id,precio_id) do update set activo=true;
 return v_id;
end; $$;
revoke all on function public.guardar_mix(uuid,text,boolean,jsonb,jsonb,text) from public,anon;
grant execute on function public.guardar_mix(uuid,text,boolean,jsonb,jsonb,text) to authenticated;
create or replace function public.actualizar_precios(p_ids uuid[],p_porcentaje numeric,p_importe numeric,p_redondeo integer,p_esperados jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
if not coalesce(public.es_admin(),false) then raise exception 'Acceso no permitido'; end if;
if p_redondeo not in (1,10,50,100,500) or p_ids is null or cardinality(p_ids)=0 then raise exception 'Selección inválida'; end if;
perform 1 from public.vegetal_precios where vegetal_id=any(p_ids) for update;
if (select coalesce(jsonb_object_agg(id::text,precio),'{}'::jsonb) from public.vegetal_precios where vegetal_id=any(p_ids)) is distinct from p_esperados then raise exception 'Los precios cambiaron. Actualizá la vista previa'; end if;
if exists(select 1 from public.vegetal_precios where vegetal_id=any(p_ids) and round((precio*(1+p_porcentaje/100)+p_importe)/p_redondeo)*p_redondeo<=0) then raise exception 'Precio inválido'; end if;
update public.vegetal_precios set precio=round((precio*(1+p_porcentaje/100)+p_importe)/p_redondeo)*p_redondeo where vegetal_id=any(p_ids);
get diagnostics n=row_count; return n;
end $$;
revoke all on function public.actualizar_precios(uuid[],numeric,numeric,integer,jsonb) from public,anon;
grant execute on function public.actualizar_precios(uuid[],numeric,numeric,integer,jsonb) to authenticated;
do $$ declare v uuid; c uuid; r uuid; x record; begin
if not exists(select 1 from public.vegetales where lower(nombre)=lower('Mix Salsa')) then
insert into public.vegetales(nombre,activo,categoria,ingredientes) values('Mix Salsa',true,'mix','Cebolla, morrón rojo y verdeo') returning id into v;
insert into public.vegetal_cortes(vegetal_id,corte) values(v,'Mix') returning id into c;
for x in select * from (values (250,4500),(500,8000),(1000,15000)) as a(peso,precio) loop
insert into public.vegetal_precios(vegetal_id,peso,precio) values(v,x.peso,x.precio) returning id into r;
insert into public.productos(vegetal_id,corte_id,precio_id,activo) values(v,c,r,true);
end loop; end if; end $$;
do $$ declare v uuid; c uuid; r uuid; x record; begin
if not exists(select 1 from public.vegetales where lower(nombre)=lower('Mix Wok')) then
insert into public.vegetales(nombre,activo,categoria,ingredientes) values('Mix Wok',true,'mix','Cebolla, verdeo, puerro, morrón rojo, zanahoria y zapallo') returning id into v;
insert into public.vegetal_cortes(vegetal_id,corte) values(v,'Mix') returning id into c;
for x in select * from (values (250,5000),(500,9000),(1000,17000)) as a(peso,precio) loop
insert into public.vegetal_precios(vegetal_id,peso,precio) values(v,x.peso,x.precio) returning id into r;
insert into public.productos(vegetal_id,corte_id,precio_id,activo) values(v,c,r,true);
end loop; end if; end $$;
do $$ declare v uuid; c uuid; r uuid; x record; begin
if not exists(select 1 from public.vegetales where lower(nombre)=lower('Mix Sopa')) then
insert into public.vegetales(nombre,activo,categoria,ingredientes) values('Mix Sopa',true,'mix','Cebolla, zanahoria, zapallo, verdeo, puerro, apio, espinaca, zapallito y zucchini') returning id into v;
insert into public.vegetal_cortes(vegetal_id,corte) values(v,'Mix') returning id into c;
for x in select * from (values (250,4000),(500,6500),(1000,12000)) as a(peso,precio) loop
insert into public.vegetal_precios(vegetal_id,peso,precio) values(v,x.peso,x.precio) returning id into r;
insert into public.productos(vegetal_id,corte_id,precio_id,activo) values(v,c,r,true);
end loop; end if; end $$;
do $$ declare v uuid; c uuid; r uuid; x record; begin
if not exists(select 1 from public.vegetales where lower(nombre)=lower('Mix Ensalada rusa')) then
insert into public.vegetales(nombre,activo,categoria,ingredientes) values('Mix Ensalada rusa',true,'mix','Papa y zanahoria') returning id into v;
insert into public.vegetal_cortes(vegetal_id,corte) values(v,'Mix') returning id into c;
for x in select * from (values (250,3000),(500,4500),(1000,8000)) as a(peso,precio) loop
insert into public.vegetal_precios(vegetal_id,peso,precio) values(v,x.peso,x.precio) returning id into r;
insert into public.productos(vegetal_id,corte_id,precio_id,activo) values(v,c,r,true);
end loop; end if; end $$;
create or replace function public.crear_pedido(p_items jsonb,p_solicitud uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare u public.usuarios%rowtype; x record; i jsonb; q integer; t numeric(14,2):=0; detalles jsonb:='[]'; pid uuid;
begin
 select * into u from public.usuarios where id=auth.uid();
 if not found or u.es_administrador is distinct from false then raise exception 'Acceso no permitido'; end if;
 if nullif(trim(u.direccion),'') is null or nullif(trim(u.telefono),'') is null then raise exception 'Datos de entrega incompletos'; end if;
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
 insert into public.pedidos(cliente_id,nombre,email,telefono,direccion,total,solicitud) values(u.id,u.nombre||' '||u.apellido,u.email,u.telefono,u.direccion,t,p_solicitud) returning id into pid;
 insert into public.pedido_detalles(pedido_id,producto_id,nombre,corte,peso,precio,cantidad) select pid,d.producto_id,d.nombre,d.corte,d.peso,d.precio,d.cantidad from jsonb_to_recordset(detalles) as d(producto_id uuid,nombre text,corte text,peso integer,precio numeric,cantidad integer);
 return pid;
end $$;
revoke all on function public.crear_pedido(jsonb,uuid) from public,anon;
grant execute on function public.crear_pedido(jsonb,uuid) to authenticated;
commit;
notify pgrst, 'reload schema';
