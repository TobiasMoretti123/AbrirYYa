-- Tras 024, ejecutar desde SQL Editor como propietario. Siempre deshace
-- el cambio de prueba. Requiere un perfil administrador existente.
begin;
do $$
declare a uuid; c uuid; antes jsonb; despues jsonb; vieja uuid; nueva uuid; base_prueba numeric;
begin
 if pg_catalog.has_table_privilege('authenticated','public.config_envios','UPDATE')
  or pg_catalog.has_table_privilege('authenticated','public.config_envios','SELECT') then
   raise exception 'config_envios quedó expuesta';
 end if;
 if pg_catalog.has_function_privilege('anon','public.obtener_tarifas_envio_admin()','EXECUTE')
  or pg_catalog.has_function_privilege('anon','public.actualizar_tarifas_envio_admin(numeric,numeric,numeric,uuid)','EXECUTE') then
   raise exception 'RPC expuesta a invitados';
 end if;
 select id into a from public.usuarios where es_administrador=true limit 1;
 if a is null then raise exception 'Falta un administrador de prueba'; end if;
 select id into c from public.usuarios where es_administrador=false limit 1;
 c:=coalesce(c,'00000000-0000-0000-0000-000000000000'::uuid);
 perform set_config('request.jwt.claim.sub',c::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
 begin
   perform public.obtener_tarifas_envio_admin();
   raise exception 'Cliente pudo leer tarifas';
 exception when insufficient_privilege then null;
 end;
 begin
   perform public.actualizar_tarifas_envio_admin(1000,300,50000,gen_random_uuid());
   raise exception 'Cliente pudo actualizar tarifas';
 exception when insufficient_privilege then null;
 end;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 antes:=public.obtener_tarifas_envio_admin();
 vieja:=(antes->>'version')::uuid;
 if antes ? 'origen' or antes ? 'origen_lat' then raise exception 'Origen expuesto'; end if;
 base_prueba:=case when (antes->>'base')::numeric=2000 then 2100 else 2000 end;
 despues:=public.actualizar_tarifas_envio_admin(base_prueba,350,50000,vieja);
 nueva:=(despues->>'version')::uuid;
 if nueva=vieja then raise exception 'Versión no actualizada'; end if;
 if (despues->>'base')::numeric<>base_prueba then raise exception 'Tarifa no guardada'; end if;
 if public.actualizar_tarifas_envio_admin(base_prueba,350,50000,nueva) is distinct from despues then
   raise exception 'Una actualización idéntica cambió la versión';
 end if;
 begin
   perform public.actualizar_tarifas_envio_admin(base_prueba,350,50000,vieja);
   raise exception 'Se aceptó una versión desactualizada';
 exception when serialization_failure then null;
 end;
 begin
   perform public.actualizar_tarifas_envio_admin(-1,350,50000,nueva);
   raise exception 'Se aceptó una tarifa negativa';
 exception when invalid_parameter_value then null;
 end;
 if public.calcular_costo_envio_amba('envio','promocion',50000,base_prueba,350,10000,50000)<>0
 or public.calcular_costo_envio_amba('envio','amba',50000,base_prueba,350,10000,50000)<>base_prueba+3500 then
   raise exception 'Falló la política promocional';
 end if;
 raise notice 'Pruebas de permisos, versión y cálculo correctas. Se revertirán los cambios.';
end $$;
rollback;
