begin;
create or replace function public.estadisticas_ventas() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare resultado jsonb;
begin
 if not coalesce(public.es_admin(), false) then
   raise exception 'Acceso no permitido' using errcode = '42501';
 end if;
 select jsonb_build_object(
   'productos', coalesce((select jsonb_agg(to_jsonb(r) order by r.valor desc, r.nombre) from (
     select d.nombre, sum(d.cantidad) as valor
     from public.pedido_detalles d join public.pedidos p on p.id=d.pedido_id
     where p.estado='Entregado' group by d.nombre order by valor desc, d.nombre limit 5
   ) r), '[]'::jsonb),
   'clientes', coalesce((select jsonb_agg(to_jsonb(r) order by r.valor desc, r.nombre, r.id) from (
     select p.cliente_id as id, coalesce(nullif(trim(concat_ws(' ',u.nombre,u.apellido)),''), (array_agg(p.nombre order by p.creado_en desc,p.id desc))[1]) as nombre, sum(p.total) as valor, count(*) as pedidos
     from public.pedidos p left join public.usuarios u on u.id=p.cliente_id
     where p.estado='Entregado' group by p.cliente_id,u.nombre,u.apellido order by valor desc,p.cliente_id limit 5
   ) r), '[]'::jsonb)
 ) into resultado;
 return resultado;
end $$;
revoke all on function public.estadisticas_ventas() from public, anon, authenticated;
grant execute on function public.estadisticas_ventas() to authenticated;
commit;
notify pgrst, 'reload schema';
