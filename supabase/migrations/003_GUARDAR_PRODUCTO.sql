-- Ejecutar después de CONFIGURAR_PRODUCTOS.sql. No borra datos.
begin;
create or replace function public.guardar_producto(p_id uuid,p_nombre text,p_activo boolean,p_cortes jsonb,p_precios jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_id uuid; c jsonb; p jsonb;
begin
 if not coalesce(public.es_admin(),false) then raise exception 'Solo un administrador puede realizar esta acción'; end if;
 if p_nombre is null or length(trim(p_nombre)) not between 2 and 80 or p_activo is null then raise exception 'Ingresá un nombre válido'; end if;
 if jsonb_typeof(p_cortes) is distinct from 'array' or jsonb_typeof(p_precios) is distinct from 'array' then raise exception 'Completá los cortes y precios'; end if;
 if jsonb_array_length(p_cortes)=0 or jsonb_array_length(p_precios)<>4 then raise exception 'Completá los cortes y los cuatro precios'; end if;
 if (select count(distinct (value->>'peso')::integer) from jsonb_array_elements(p_precios))<>4 then raise exception 'Completá los cuatro pesos'; end if;
 if exists(select 1 from public.vegetales where lower(trim(nombre))=lower(trim(p_nombre)) and id is distinct from p_id) then raise exception 'Ya existe un producto con ese nombre'; end if;
 if p_id is null then insert into public.vegetales(nombre,activo) values(trim(p_nombre),p_activo) returning id into v_id;
 else update public.vegetales set nombre=trim(p_nombre),activo=p_activo where id=p_id returning id into v_id;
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
revoke all on function public.guardar_producto(uuid,text,boolean,jsonb,jsonb) from public, anon;
grant execute on function public.guardar_producto(uuid,text,boolean,jsonb,jsonb) to authenticated;
commit;
