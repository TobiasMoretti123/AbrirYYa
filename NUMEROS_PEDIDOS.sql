begin;
lock table public.pedidos in access exclusive mode;
alter table public.pedidos add column if not exists numero_pedido bigint;
create sequence if not exists public.pedidos_numero_seq as bigint;
alter sequence public.pedidos_numero_seq owned by public.pedidos.numero_pedido;
-- Numerar pedidos existentes cronológicamente, sin cambiar números ya asignados.
with base as (select coalesce(max(numero_pedido),0) as ultimo from public.pedidos),
 pendientes as (select id, row_number() over (order by creado_en,id) as posicion from public.pedidos where numero_pedido is null)
update public.pedidos p set numero_pedido=base.ultimo+pendientes.posicion from base,pendientes where p.id=pendientes.id;
select setval('public.pedidos_numero_seq', greatest(coalesce((select max(numero_pedido) from public.pedidos),0), (select last_value from public.pedidos_numero_seq)), exists(select 1 from public.pedidos) or (select is_called from public.pedidos_numero_seq));
alter table public.pedidos alter column numero_pedido set default nextval('public.pedidos_numero_seq'::regclass);
alter table public.pedidos alter column numero_pedido set not null;
create unique index if not exists pedidos_numero_pedido_uidx on public.pedidos(numero_pedido);
revoke all on sequence public.pedidos_numero_seq from public, anon, authenticated;
commit;
notify pgrst, 'reload schema';
