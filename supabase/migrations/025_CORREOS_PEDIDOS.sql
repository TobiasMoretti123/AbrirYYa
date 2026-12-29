begin;

-- Cola interna: sin direcciones de correo ni datos de productos duplicados.
create table if not exists public.pedido_email_outbox (
  pedido_id uuid primary key references public.pedidos(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente','enviando','enviado','revision','omitido')),
  intentos integer not null default 0 check (intentos >= 0),
  creado_en timestamptz not null default now(),
  proximo_intento timestamptz not null default now(),
  lease_id uuid,
  lease_hasta timestamptz,
  enviado_en timestamptz,
  ultimo_error text
);
alter table public.pedido_email_outbox enable row level security;
revoke all on public.pedido_email_outbox from public,anon,authenticated;
grant select,update on public.pedido_email_outbox to service_role;
create index if not exists pedido_email_outbox_pendiente_idx
  on public.pedido_email_outbox(proximo_intento,creado_en) where estado='pendiente';

-- Se ejecuta dentro de la misma transacción que crea el pedido.
-- Si el pedido no se confirma, la fila de la cola tampoco se confirma.
-- NO hay envío HTTP ni backfill de pedidos históricos.
create or replace function public.encolar_correo_pedido()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.pedido_email_outbox(pedido_id) values(new.id)
    on conflict(pedido_id) do nothing;
  return new;
end $$;
revoke all on function public.encolar_correo_pedido() from public,anon,authenticated;
drop trigger if exists encolar_correo_pedido on public.pedidos;
create trigger encolar_correo_pedido after insert on public.pedidos
for each row execute function public.encolar_correo_pedido();

-- Reserva atómica: un pedido solo puede estar en manos de un trabajador.
-- Envíos interrumpidos son ambiguos: NO se reenvían automáticamente.
create or replace function public.reservar_correo_pedido()
returns setof public.pedido_email_outbox
language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  update public.pedido_email_outbox
    set estado='revision',ultimo_error='reserva_vencida',lease_id=null,lease_hasta=null
    where estado='enviando' and lease_hasta <= now();
  select q.pedido_id into v_id from public.pedido_email_outbox q
    where q.estado='pendiente' and q.proximo_intento<=now()
    order by q.creado_en,q.pedido_id limit 1 for update skip locked;
  if not found then return; end if;
  return query update public.pedido_email_outbox q
    set estado='enviando',lease_id=pg_catalog.gen_random_uuid(),
        lease_hasta=now()+interval '3 minutes',intentos=q.intentos+1
    where q.pedido_id=v_id returning q.*;
end $$;
revoke all on function public.reservar_correo_pedido() from public,anon,authenticated;
grant execute on function public.reservar_correo_pedido() to service_role;
commit;
notify pgrst, 'reload schema';
