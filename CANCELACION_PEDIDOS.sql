begin;
alter table public.pedidos add column if not exists motivo_cancelacion text;
alter table public.pedidos add column if not exists oculto_cliente boolean not null default false;
alter table public.pedidos add column if not exists oculto_admin boolean not null default false;
drop function if exists public.cambiar_estado_pedido(uuid,text,text);
create or replace function public.cambiar_estado_pedido(p_id uuid,p_anterior text,p_estado text,p_motivo text default null) returns void
language plpgsql security definer set search_path='' as $$
declare actual text;
begin
 if not public.es_admin() then raise exception 'Acceso no permitido'; end if;
 select estado into actual from public.pedidos where id=p_id for update;
 if not found or actual is distinct from p_anterior then raise exception 'Pedido actualizado'; end if;
 if p_estado is null or p_estado not in ('Pendiente','Confirmado','En preparación','En camino','Entregado','Cancelado') then raise exception 'Cambio de estado inválido'; end if;
 if p_estado='Cancelado' and (nullif(btrim(p_motivo),'') is null or char_length(btrim(p_motivo))>500) then raise exception 'Motivo inválido'; end if;
 update public.pedidos set estado=p_estado,motivo_cancelacion=case when p_estado='Cancelado' then btrim(p_motivo) else null end,oculto_cliente=false,oculto_admin=false where id=p_id;
end $$;
revoke all on function public.cambiar_estado_pedido(uuid,text,text,text) from public,anon;
grant execute on function public.cambiar_estado_pedido(uuid,text,text,text) to authenticated;
create or replace function public.ocultar_pedido_cancelado(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare p public.pedidos%rowtype;
begin
 if auth.uid() is null then raise exception 'Acceso no permitido'; end if;
 select * into p from public.pedidos where id=p_id for update;
 if not found or p.estado<>'Cancelado' or not (public.es_admin() or p.cliente_id=auth.uid()) then raise exception 'Acceso no permitido'; end if;
 if public.es_admin() then update public.pedidos set oculto_admin=true where id=p_id;
 else update public.pedidos set oculto_cliente=true where id=p_id; end if;
end $$;
revoke all on function public.ocultar_pedido_cancelado(uuid) from public,anon;
grant execute on function public.ocultar_pedido_cancelado(uuid) to authenticated;
commit;
notify pgrst, 'reload schema';
