-- Ejecutar tras migración 022 en SQL Editor. No modifica datos.
do $$
declare cfg public.config_envios%rowtype;
begin
 select * into cfg from public.config_envios where id=true;
 if not found then raise exception 'Falta configuración privada'; end if;
 if not public.envio_disponible(cfg,'coordinar') or public.envio_disponible(cfg,'retiro') then
  raise exception 'Métodos de entrega incorrectos';
 end if;
 if public.calcular_costo_envio_amba('coordinar',null,10000,null,null,0,null) is distinct from 0::numeric then
  raise exception 'Se aplicó un cargo de envío automático a una coordinación';
 end if;
 if public.calcular_costo_envio_amba('envio','promocion',50000,1000,300,10000,50000) is distinct from 0::numeric
 or public.calcular_costo_envio_amba('envio','amba',50000,1000,300,10000,50000) is distinct from 4000::numeric then
  raise exception 'Cambió la promoción anterior';
 end if;
 if pg_catalog.has_table_privilege('authenticated','public.config_envios','SELECT')
 or pg_catalog.has_table_privilege('authenticated','public.config_envios','UPDATE') then
  raise exception 'La configuración no es privada';
 end if;
 if not public.domicilio_busqueda_valida('{"calle":"Calle de prueba","numero":"10","provincia":"02","departamento":"","calle_id":"0200001001234"}'::jsonb)
 or public.domicilio_busqueda_valida('null'::jsonb)
 or public.domicilio_busqueda_valida('{"calle":"A"}'::jsonb)
 or public.domicilio_busqueda_valida('{}'::jsonb) then
  raise exception 'Validación de domicilio incorrecta';
 end if;
 raise notice 'Pruebas de coordinación y privacidad correctas';
end $$;
