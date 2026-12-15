begin;
create table if not exists public.config_envios (
 id boolean primary key default true check(id), habilitado boolean not null default false, retiro boolean not null default false,
 origen text not null default '', base numeric(12,2) not null default 0 check(base>=0), por_km numeric(12,2) not null default 0 check(por_km>=0), max_km numeric(8,2) not null default 10 check(max_km>0 and max_km<=100), gratis_desde numeric(12,2) check(gratis_desde>0),
 desde time not null default '09:00', hasta time not null default '18:00', version uuid not null default gen_random_uuid(), check(desde<hasta));
insert into public.config_envios(id) values(true) on conflict do nothing;
alter table public.config_envios enable row level security;
revoke all on public.config_envios from anon,authenticated;
grant select,update on public.config_envios to authenticated;
create policy config_admin on public.config_envios for all to authenticated using(public.es_admin()) with check(public.es_admin());
create function public.version_envios() returns trigger language plpgsql set search_path='' as $$ begin new.version:=gen_random_uuid(); return new; end $$;
create trigger version_envios before update on public.config_envios for each row execute function public.version_envios();
create function public.envio_disponible(c public.config_envios,m text) returns boolean language sql stable set search_path='' as $$ select (case m when 'envio' then c.habilitado when 'retiro' then c.retiro else false end) and (now() at time zone 'America/Argentina/Buenos_Aires')::time between c.desde and c.hasta $$;
create table public.cotizaciones_envio(id uuid primary key default gen_random_uuid(), cliente_id uuid not null, metodo text not null check(metodo in ('envio','retiro')), direccion text not null, distancia_m integer not null check(distancia_m>=0), precio numeric(12,2) not null check(precio>=0), version uuid not null, vence timestamptz not null default now()+interval '10 minutes', usado boolean not null default false);
alter table public.cotizaciones_envio enable row level security;
revoke all on public.cotizaciones_envio from anon,authenticated;
grant all on public.cotizaciones_envio,public.config_envios to service_role;
alter table public.pedidos add column subtotal_productos numeric(14,2), add column costo_envio numeric(12,2) not null default 0, add column metodo_entrega text not null default 'anterior', add column distancia_m integer;
update public.pedidos set subtotal_productos=total where subtotal_productos is null;
revoke execute on function public.crear_pedido(jsonb,uuid) from public,anon,authenticated;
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
 if cot.version<>cfg.version or not public.envio_disponible(cfg,cot.metodo) then raise exception 'Configuración de envío modificada'; end if;
 if cot.metodo='envio' and cot.distancia_m>cfg.max_km*1000 then raise exception 'Fuera de cobertura'; end if;
 envio:=case when cot.metodo='retiro' or (cfg.gratis_desde is not null and t>=cfg.gratis_desde) then 0 else round(cfg.base+cfg.por_km*cot.distancia_m/1000,2) end;
 if envio<>cot.precio then raise exception 'Cotización modificada'; end if;
 update public.cotizaciones_envio set usado=true where id=cot.id;
 insert into public.pedidos(cliente_id,nombre,email,telefono,direccion,total,solicitud,subtotal_productos,costo_envio,metodo_entrega,distancia_m) values(u.id,u.nombre||' '||u.apellido,u.email,u.telefono,cot.direccion,t+envio,p_solicitud,t,envio,cot.metodo,cot.distancia_m) returning id into pid;
 insert into public.pedido_detalles(pedido_id,producto_id,nombre,corte,peso,precio,cantidad) select pid,d.producto_id,d.nombre,d.corte,d.peso,d.precio,d.cantidad from jsonb_to_recordset(detalles) as d(producto_id uuid,nombre text,corte text,peso integer,precio numeric,cantidad integer);
 return pid;
end $$;
revoke all on function public.crear_pedido(jsonb,uuid,uuid) from public,anon;
grant execute on function public.crear_pedido(jsonb,uuid,uuid) to authenticated;
commit;
notify pgrst, 'reload schema';
