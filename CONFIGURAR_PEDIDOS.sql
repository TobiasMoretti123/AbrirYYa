begin;
create table if not exists public.pedidos (
 id uuid primary key default gen_random_uuid(), cliente_id uuid not null,
 nombre text not null, email text not null, telefono text not null, direccion text not null,
 total numeric(14,2) not null check(total>0), estado text not null default 'Pendiente',
 creado_en timestamptz not null default now(), solicitud uuid not null,
 unique(cliente_id,solicitud)
);
create table if not exists public.pedido_detalles (
 id uuid primary key default gen_random_uuid(), pedido_id uuid not null references public.pedidos(id),
 producto_id uuid not null, nombre text not null, corte text not null, peso integer not null,
 precio numeric(12,2) not null, cantidad integer not null check(cantidad between 1 and 99)
);
alter table public.pedidos enable row level security;
alter table public.pedido_detalles enable row level security;
revoke all on public.pedidos, public.pedido_detalles from anon, authenticated;
grant select on public.pedidos, public.pedido_detalles to authenticated;
drop policy if exists leer_pedidos on public.pedidos;
create policy leer_pedidos on public.pedidos for select to authenticated using(cliente_id=auth.uid() or public.es_admin());
drop policy if exists leer_detalles on public.pedido_detalles;
create policy leer_detalles on public.pedido_detalles for select to authenticated using(exists(select 1 from public.pedidos p where p.id=pedido_id));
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
 select p.id,v.nombre,c.corte,r.peso,r.precio into x from public.productos p join public.vegetales v on v.id=p.vegetal_id join public.vegetal_cortes c on c.id=p.corte_id join public.vegetal_precios r on r.id=p.precio_id where p.id=(i->>'id')::uuid and p.activo and v.activo;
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
