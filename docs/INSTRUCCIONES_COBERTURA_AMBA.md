# Abrir Y Ya — envíos a todo el AMBA

> **Actualización:** si instalás el parche de gestión integrada, seguí [INSTRUCCIONES_CONFIGURACION_ENVIOS.md](INSTRUCCIONES_CONFIGURACION_ENVIOS.md). La migración 020 convierte el mínimo fijo en un valor editable. Este documento describe la versión anterior (019); no vuelvas a ejecutar 019 si ya fue aplicada.

## Reglas
- Cobertura: CABA y los 40 partidos de Buenos Aires incluidos en la definición de AMBA de Argentina.gob.ar.
- Envío gratis únicamente en Avellaneda, Lanús y CABA cuando el subtotal de productos (después de descuentos, antes del envío) es >= $50.000 ARS.
- En el resto del AMBA, y debajo del mínimo en las tres zonas promocionales, se aplica tarifa base + kilómetros de recorrido de ida × precio por kilómetro.
- Fuera del AMBA no se ofrece envío a domicilio; el retiro sigue disponible si está habilitado.
- No hay un límite fijo de kilómetros ni restricción horaria.
- El administrador conserva control de origen, tarifa base, precio por km, habilitación de envíos y retiro. El umbral promocional queda fijo en $50.000.
- Georef (Datos Argentina) determina la zona a partir de las coordenadas confirmadas en el mapa. HeiGIT/ORS calcula la ruta. La dirección escrita por el cliente no determina el beneficio. Si Georef falla no se permite cotizar hasta poder validar la cobertura.
- La base de datos verifica la cotización, los precios reales, los descuentos, la regla de zona y el costo al confirmar la compra. Se conserva el municipio en los nuevos pedidos. No se alteran pedidos históricos.

Fuentes:
- https://www.argentina.gob.ar/dami/centro/amba
- https://www.argentina.gob.ar/georef/ejemplos-de-uso
- https://www.argentina.gob.ar/node/473638

## Instalar el parche

1. Hacé una copia de seguridad del proyecto local y de Supabase. Si es posible, probá en una instancia separada de desarrollo. En el caso de la beta, suspendé temporalmente el acceso mientras cambiás backend/frontend.
2. Extraé el ZIP **dentro de la raíz del proyecto AbrirYYa**, donde están package.json, src y supabase. Aceptá reemplazar los archivos coincidentes. Es un parche de la versión AbrirYYa_Beta, no un proyecto autónomo; si modificaste esos mismos archivos desde la beta, compará entradas con Git antes de sobrescribirlos. No incluye ni reemplaza .env.local, .git ni wrangler.jsonc.
3. Supabase → SQL Editor → New query. Copiá y ejecutá el contenido completo de supabase/migrations/019_COBERTURA_AMBA.sql. Requiere haber aplicado hasta 016 inclusive (y 017–018 para la beta). No vuelvas a ejecutar las migraciones viejas. Las cotizaciones abiertas se invalidan; los pedidos previos se conservan.
4. Desde PowerShell, parado en la carpeta de AbrirYYa ya vinculada a tu proyecto Supabase, ejecutá:

   ```powershell
   supabase functions deploy cotizar-envio
   ```

   Si el enlace no existe, vinculá el proyecto correcto con supabase link --project-ref TU_PROJECT_REF. No desactives la autenticación. El secreto ORS_API_KEY que ya configuraste sigue utilizándose. Georef no necesita otra clave para la consulta pública.
5. Probá localmente:

   ```powershell
   npm ci
   npm run dev
   npm run build
   ```

6. Como administrador, revisá Configuración de envíos. Confirmá que el origen, las tarifas y los métodos habilitados sean correctos. El campo anterior de distancia máxima ya no aparece.
7. Probá como cliente las combinaciones de la tabla inferior y verificá el detalle del pedido en Gestión de envíos.
8. Cuando las pruebas sean correctas, subí los cambios a tu repositorio:

   ```powershell
   git status
   git add src supabase/functions/cotizar-envio supabase/migrations/019_COBERTURA_AMBA.sql docs/INSTRUCCIONES_COBERTURA_AMBA.md tests/cobertura-amba.test.mjs tests/costo-envio-amba.sql
   git commit -m "Ampliar cobertura AMBA y envio gratuito por zona"
   git push origin main
   ```

   Comprobá que Cloudflare Workers haya desplegado el nuevo commit (si configuraste integración automática con GitHub). Si desplegás manualmente con Wrangler, ejecutá tu comando de despliegue habitual después del build desde tu proyecto con la configuración existente. React y las Edge Functions se despliegan por separado.

## Pruebas esperadas

| Zona | Subtotal | Resultado |
| --- | ---: | --- |
| Avellaneda | $49.999,99 | Tarifa por distancia |
| Avellaneda | $50.000 | Gratis |
| Lanús | $55.000 | Gratis |
| CABA | $50.000 | Gratis |
| Quilmes | $65.000 | Tarifa por distancia |
| Tigre | $80.000 | Tarifa por distancia |
| Zárate | $50.000 | Tarifa por distancia si existe ruta |
| Mar del Plata | $80.000 | Sin cobertura a domicilio |
| Retiro habilitado | Cualquier importe | Gratis |

Con Node 22.18+ o 24, ejecutar `node --test tests/cobertura-amba.test.mjs` para comprobar los 40 partidos y CABA, respuestas anómalas y fallos de Georef mediante respuestas simuladas. Para comprobar la fórmula SQL sin crear pedidos, ejecutar el contenido de tests/costo-envio-amba.sql en SQL Editor tras aplicar la migración.

## Alcance de la validación
Las pruebas unitarias de clasificación pasaron con datos simulados. No se pudo verificar desde el entorno la API real, ejecutar PostgreSQL ni instalar las dependencias npm necesarias para compilar el frontend. Por eso hay que completar los pasos 3–7 antes de publicar. Georef y HeiGIT son servicios externos; revisar disponibilidad, privacidad de los datos de ubicación y límites de uso para el entorno comercial.
