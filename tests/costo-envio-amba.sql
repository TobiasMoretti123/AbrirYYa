-- Ejecutar después de aplicar 020. No crea pedidos ni modifica datos.
do $$
begin
 if public.calcular_costo_envio_amba('envio','promocion',49999.99,1000,300,10000,50000) is distinct from 4000::numeric then
  raise exception 'Falló promoción: por debajo del umbral';
 end if;
 if public.calcular_costo_envio_amba('envio','promocion',50000,1000,300,10000,50000) is distinct from 0::numeric then
  raise exception 'Falló promoción: importe exacto';
 end if;
 if public.calcular_costo_envio_amba('envio','promocion',60000,1000,300,10000,75000) is distinct from 4000::numeric then
  raise exception 'Falló promoción: cambio de umbral';
 end if;
 if public.calcular_costo_envio_amba('envio','promocion',75000,1000,300,10000,75000) is distinct from 0::numeric then
  raise exception 'Falló promoción: nuevo umbral exacto';
 end if;
 if public.calcular_costo_envio_amba('envio','amba',80000,1000,300,10000,50000) is distinct from 4000::numeric then
  raise exception 'Falló tarifa: resto del AMBA';
 end if;
 if public.calcular_costo_envio_amba('envio','amba',50000,1000,300,125000,50000) is distinct from 38500::numeric then
  raise exception 'Falló tarifa: trayecto largo dentro del AMBA';
 end if;
 if public.calcular_costo_envio_amba('envio','amba',20000,1000,300,10001,50000) is distinct from 4000.30::numeric then
  raise exception 'Falló redondeo';
 end if;
 if public.calcular_costo_envio_amba('retiro',null,10000,1000,300,0,50000) is distinct from 0::numeric then
  raise exception 'Falló retiro';
 end if;
 begin
  perform public.calcular_costo_envio_amba('envio',null,80000,1000,300,10000,50000);
  raise exception 'Se aceptó una zona no verificada';
 exception when raise_exception then
  if sqlerrm <> 'Fuera de cobertura' then raise; end if;
 end;
 begin
  perform public.calcular_costo_envio_amba('envio','promocion',80000,1000,300,10000,0);
  raise exception 'Se aceptó un mínimo inválido';
 exception when raise_exception then
  if sqlerrm <> 'Datos de entrega incompletos' then raise; end if;
 end;
 if public.minimo_envio_gratis() is distinct from (select gratis_desde from public.config_envios where id=true) then
  raise exception 'Falló lectura del mínimo vigente';
 end if;
 if pg_catalog.has_function_privilege('anon','public.minimo_envio_gratis()','EXECUTE') then
  raise exception 'El mínimo se expuso a invitados';
 end if;
 if not pg_catalog.has_function_privilege('authenticated','public.minimo_envio_gratis()','EXECUTE') then
  raise exception 'No se habilitó la lectura autenticada del mínimo';
 end if;
 if pg_catalog.has_function_privilege('authenticated','public.calcular_costo_envio_amba(text,text,numeric,numeric,numeric,integer,numeric)','EXECUTE') then
  raise exception 'Se expuso la función interna de cálculo a clientes';
 end if;
 raise notice 'Pruebas de costo de envío correctas';
end $$;
