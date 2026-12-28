begin;

-- Sólo se exponen los tres importes y la versión al administrador.
-- El domicilio de despacho, las coordenadas y los métodos de entrega
-- siguen siendo privados. No reabrir la tabla a authenticated.
revoke all on public.config_envios from public,anon,authenticated;

create or replace function public.obtener_tarifas_envio_admin()
returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare c public.config_envios%rowtype;
begin
 if not coalesce(public.es_admin(),false) then
   raise exception 'Acceso no permitido' using errcode='42501';
 end if;
 select * into c from public.config_envios where id=true;
 if not found then raise exception 'Configuración no disponible'; end if;
 return jsonb_build_object('base',c.base,'por_km',c.por_km,
   'gratis_desde',c.gratis_desde,'version',c.version);
end $$;

create or replace function public.actualizar_tarifas_envio_admin(
 p_base numeric,p_por_km numeric,p_gratis_desde numeric,p_version uuid
) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c public.config_envios%rowtype;
begin
 if not coalesce(public.es_admin(),false) then
   raise exception 'Acceso no permitido' using errcode='42501';
 end if;
 -- Rechazar importes nulos, negativos, fuera de rango (incluidos NaN e
 -- infinitos) o con fracciones de centavo. Evitar envío cero en todo el AMBA.
 if p_base is null or p_por_km is null or p_gratis_desde is null
    or p_base not between 0 and 9999999999.99
    or p_por_km not between 0 and 9999999999.99
    or p_gratis_desde not between 0.01 and 9999999999.99
    or p_base<>trunc(p_base,2) or p_por_km<>trunc(p_por_km,2)
    or p_gratis_desde<>trunc(p_gratis_desde,2)
    or (p_base=0 and p_por_km=0) then
   raise exception 'Tarifas inválidas' using errcode='22023';
 end if;
 select * into c from public.config_envios where id=true for update;
 if not found then raise exception 'Configuración no disponible'; end if;
 -- Evitar pisar cambios de otro administrador.
 if c.version is distinct from p_version then
   raise exception 'Configuración modificada' using errcode='40001';
 end if;
 -- El trigger version_envios actualiza la versión si cambian los importes.
 -- No cambiar nada si el formulario es idéntico.
 if (c.base,c.por_km,c.gratis_desde) is distinct from (p_base,p_por_km,p_gratis_desde) then
   update public.config_envios
     set base=p_base,por_km=p_por_km,gratis_desde=p_gratis_desde
     where id=true returning * into c;
 end if;
 return jsonb_build_object('base',c.base,'por_km',c.por_km,
   'gratis_desde',c.gratis_desde,'version',c.version);
end $$;

revoke all on function public.obtener_tarifas_envio_admin() from public,anon,authenticated;
revoke all on function public.actualizar_tarifas_envio_admin(numeric,numeric,numeric,uuid) from public,anon,authenticated;
grant execute on function public.obtener_tarifas_envio_admin() to authenticated;
grant execute on function public.actualizar_tarifas_envio_admin(numeric,numeric,numeric,uuid) to authenticated;

commit;
notify pgrst,'reload schema';
