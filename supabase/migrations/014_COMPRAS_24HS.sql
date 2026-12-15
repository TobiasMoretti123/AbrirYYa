begin;
create or replace function public.envio_disponible(c public.config_envios,m text)
returns boolean language sql stable set search_path='' as $$
 select case m when 'envio' then c.habilitado when 'retiro' then c.retiro else false end
$$;
commit;
notify pgrst, 'reload schema';
