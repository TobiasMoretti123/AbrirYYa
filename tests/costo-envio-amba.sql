-- Prueba opcional para SQL Editor, después de aplicar 019.
-- No crea pedidos ni modifica ningún dato.
do $$
begin
 if public.calcular_costo_envio_amba('envio','promocion',49999.99,1000,300,10000) is distinct from 4000::numeric then
  raise exception 'Falló promoción: por debajo del umbral';
 end if;
 if public.calcular_costo_envio_amba('envio','promocion',50000,1000,300,10000) is distinct from 0::numeric then
  raise exception 'Falló promoción: importe exacto';
 end if;
 if public.calcular_costo_envio_amba('envio','promocion',80000,1000,300,10000) is distinct from 0::numeric then
  raise exception 'Falló promoción: importe superior';
 end if;
 if public.calcular_costo_envio_amba('envio','amba',80000,1000,300,10000) is distinct from 4000::numeric then
  raise exception 'Falló tarifa: resto del AMBA';
 end if;
 if public.calcular_costo_envio_amba('envio','amba',50000,1000,300,125000) is distinct from 38500::numeric then
  raise exception 'Falló tarifa: trayecto largo dentro del AMBA';
 end if;
 if public.calcular_costo_envio_amba('envio','amba',20000,1000,300,10001) is distinct from 4000.30::numeric then
  raise exception 'Falló redondeo';
 end if;
 if public.calcular_costo_envio_amba('retiro',null,10000,1000,300,0) is distinct from 0::numeric then
  raise exception 'Falló retiro';
 end if;
 begin
  perform public.calcular_costo_envio_amba('envio',null,80000,1000,300,10000);
  raise exception 'Se aceptó una zona no verificada';
 exception when raise_exception then
  if sqlerrm <> 'Fuera de cobertura' then raise; end if;
 end;
 raise notice 'Pruebas de costo de envío correctas';
end $$;
