begin;
alter table public.pedidos drop constraint if exists pedidos_estado_valido;
alter table public.pedidos add constraint pedidos_estado_valido check (estado in ('Pendiente','Confirmado','En preparación','En camino','Entregado','Cancelado'));
create or replace function public.cambiar_estado_pedido(p_id uuid,p_anterior text,p_estado text) returns void
language plpgsql security definer set search_path='' as $$
declare actual text;
begin
 if not public.es_admin() then raise exception 'Acceso no permitido'; end if;
 select estado into actual from public.pedidos where id=p_id for update;
 if not found or actual is distinct from p_anterior then raise exception 'Pedido actualizado'; end if;
 if p_estado is null or p_estado not in ('Pendiente','Confirmado','En preparación','En camino','Entregado','Cancelado') then raise exception 'Cambio de estado inválido'; end if;
 update public.pedidos set estado=p_estado where id=p_id;
end $$;
revoke all on function public.cambiar_estado_pedido(uuid,text,text) from public,anon;
grant execute on function public.cambiar_estado_pedido(uuid,text,text) to authenticated;
commit;
notify pgrst, 'reload schema';
