begin;
-- Los horarios se conservan para una futura gestión de repartidores.
create or replace function public.envio_disponible(c public.config_envios,m text)
returns boolean language sql stable set search_path='' as $$
 select case m when 'envio' then c.habilitado when 'retiro' then c.retiro else false end
$$;
-- No activar una configuración sin consentimiento del administrador.
-- Limitar solicitudes de mapas por cliente, incluso cuando la dirección falla.
create table if not exists public.envio_solicitudes_limite (
 cliente_id uuid primary key, ventana timestamptz not null, cantidad integer not null
);
alter table public.envio_solicitudes_limite enable row level security;
revoke all on public.envio_solicitudes_limite from public,anon,authenticated;
grant all on public.envio_solicitudes_limite to service_role;
create or replace function public.reservar_cotizacion_envio(p_cliente uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 insert into public.envio_solicitudes_limite as l(cliente_id,ventana,cantidad)
 values(p_cliente,now(),1)
 on conflict(cliente_id) do update set
 ventana=case when l.ventana<=now()-interval '1 minute' then now() else l.ventana end,
 cantidad=case when l.ventana<=now()-interval '1 minute' then 1 else least(l.cantidad+1,7) end
 returning cantidad into n;
 return n<=6;
end $$;
revoke all on function public.reservar_cotizacion_envio(uuid) from public,anon,authenticated;
grant execute on function public.reservar_cotizacion_envio(uuid) to service_role;
commit;
notify pgrst, 'reload schema';
