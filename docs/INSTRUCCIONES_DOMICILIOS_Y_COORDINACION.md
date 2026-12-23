# Abrir Y Ya — Domicilio por dirección y pedidos coordinados

Actualización acumulativa posterior a Presentaciones Flexibles (021).
Conserva los productos, mezclas por peso/personas, ofertas, pedidos, reseñas,
usuarios y estadísticas. No requiere otra dependencia ni una nueva API key.

## Instalar (orden importante)

1. Guardá una copia del proyecto y de tu base de datos. Si la beta está
   publicada, suspendé su acceso mientras actualizás para evitar mezclar un
   frontend viejo con el nuevo backend.
2. Extraé el ZIP en la carpeta que contiene package.json. Reemplazá los archivos
   indicados. Conservá tus archivos no incluidos, especialmente .env.local.
   Es un parche acumulativo, no el proyecto completo.
3. En Supabase → SQL Editor ejecutá la migración
   `supabase/migrations/022_DOMICILIOS_Y_COORDINACION.sql` completa, una sola
   vez. Requiere que ya hayas aplicado hasta 021; si aún no aplicaste 021,
   ejecutá primero `021_PRESENTACIONES_FLEXIBLES.sql`, incluida en el ZIP.
   Cada migración abre su propia transacción. Si aparece un error, detenete y
   no ejecutes trozos aislados. No vuelvas a ejecutar otras migraciones anteriores.
4. Desde la carpeta del proyecto en PowerShell, desplegá la función actualizada:

   ```powershell
   supabase functions deploy cotizar-envio
   ```

   Usá el mismo proyecto Supabase que tenías vinculado. Se incluye la carpeta
   `supabase/functions/_shared`, necesaria tanto para React como para la
   Edge Function; no la omitas al copiar. No hace falta cambiar ORS_API_KEY ni
   agregar claves de Georef. No se necesita desplegar admin-usuarios de nuevo.
5. Probá localmente:

   ```powershell
   npm run dev
   node --test tests/*.test.mjs
   npm run build
   ```

   Si querés ejecutar pruebas SQL en el SQL Editor después de migrar,
   usá el archivo `tests/domicilios-coordinacion.sql`; sólo lee datos y valida
   permisos y reglas de precios. No crea pedidos.
6. Subí a GitHub y publicá en Cloudflare sólo después de comprobar la
   funcionalidad completa. Conservá el registro privado de la beta si
   todavía corresponde.

## Cómo usarlo

- En Registro, el cliente escribe provincia, partido/departamento (no
  necesario en CABA), calle y altura. Pulsa Buscar dirección y selecciona
  el resultado correcto. El domicilio se persiste en su perfil al crear
  la cuenta, incluso si falta confirmar el correo.
- Se mantienen las validaciones de correo, contraseña y teléfono.
  Durante la beta el registro público sigue deshabilitado si estaba
  deshabilitado previamente. Para ensayar el registro en un entorno de prueba
  podés habilitar VITE_REGISTRO_PUBLICO=true y los registros autorizados
  de Supabase, sin publicar esa configuración accidentalmente.
- Si un domicilio no aparece o el servicio de búsqueda falla, puede guardarse
  sin verificar después de intentar la consulta. Así el cliente puede
  registrarse y elegir **Coordinar con el vendedor**; no puede obtener una
  cotización automática hasta seleccionar una dirección reconocida.
- Los clientes existentes conservan su dirección, pero deben seleccionar
  nuevamente su domicilio una sola vez desde Mi perfil o el carrito para
  obtener una cotización automática por dirección. No se convierten
  ubicaciones antiguas a ciegas. Los pedidos anteriores no se modifican.
- Debajo del nombre del cliente en el menú aparece su dirección habitual.
  Si es muy larga se acorta visualmente y al pulsarla abre Mi perfil.
- En el carrito hay Envío a domicilio o Coordinar con el vendedor. Esta
  segunda opción registra el pedido con su subtotal de productos y sin
  un cargo de envío automático; lugar, horario y eventual costo adicional
  quedan a acordar. No afirma que el envío sea gratuito.
- El pedido coordinado aparece como tal en Gestión de envíos y Mis pedidos.
  Después de confirmarlo el cliente vuelve a Mis pedidos y puede consultar
  los contactos desde el detalle del pedido pendiente.
- Los pedidos históricos que usaban el método retiro conservan su dato y
  se identifican como anteriores, pero ya no pueden crearse pedidos de retiro.

## Agregar teléfonos de vendedores más adelante

Los contactos están vacíos a pedido. Editá `src/config/contactos.js` y agregá
entradas de este estilo (reemplazá los textos y el número por tus datos
comerciales reales, autorizados para que los vean los clientes):

```js
export const VENDEDORES = [
  { nombre: 'Nombre del vendedor', whatsapp: 'NUMERO_INTERNACIONAL' },
]
```

El valor de whatsapp debe ser exclusivamente dígitos (por ejemplo,
el prefijo 549 seguido de código de área y número, sin +, sin espacios).
Podés agregar más de un contacto cuando quieras, volver a ejecutar el build
y publicar. Hasta entonces se muestra un aviso de contactos pendientes,
sin inventar teléfonos.

## API de direcciones y tarifas privadas

Georef es una API pública, gratuita y sin autenticación de Datos Argentina:
https://www.argentina.gob.ar/georef/normalizacion-de-direcciones
https://www.argentina.gob.ar/georef/georef-servicio-de-normalizacion-de-direcciones-y-unidades-territoriales-de-argentina-6

Se consulta sólo al pulsar Buscar, no en cada tecla. Incluye coordenadas
aproximadas y no garantiza reconocer todas las alturas. La consulta inicial
no necesita iniciar sesión. No se envían nombres, teléfono, correo ni
referencias personales a Georef. Al cotizar, el servidor vuelve a resolver
la identidad de la dirección (provincia, partido y código de calle), consulta
la cobertura AMBA y obtiene la distancia por calles con OpenRouteService.
No confía en coordenadas ni en una zona promocional enviadas por el cliente.
El precio final se verifica nuevamente en el RPC de creación de pedido.

La administración de envíos ahora muestra exclusivamente los pedidos.
La configuración anterior sigue en la tabla privada `config_envios` porque
la app necesita tarifa base, precio por km, mínimo promocional y punto de
despacho interno. El origen no es un local abierto al público; se mantiene
privado. Se revocaron los permisos select/update a los usuarios autenticados
sobre esa tabla. No se cambian tus tarifas actuales; el envío automático
conserva el mínimo vigente y la promoción sólo en Avellaneda, Lanús y CABA.
El método coordinar queda disponible aunque el envío automático esté
deshabilitado.

Si alguna vez necesitás cambiar tarifas u origen, hacelo con SQL Editor
como propietario del proyecto, no desde la app. Si la configuración
anterior tenía origen_lat/origen_lng ya guardados, se usan esos puntos
para calcular recorridos. Si sólo había un texto de origen, se conserva
el camino anterior de ORS para resolver ese origen privado. Para modificarlo
a futuro, guardá las coordenadas correctas del punto real de despacho;
no hace falta un local ni publicar la dirección de origen.

## Pruebas de aceptación

- Registrar un cliente nuevo con una dirección de prueba y confirmar su correo.
- Iniciar sesión, ver el domicilio debajo de su nombre y modificarlo en Mi perfil.
- Probar cambio de domicilio alternativo sin guardarlo como habitual; comprobar
  que el nombre de la dirección en el menú no cambia.
- Probar carrito con una dirección AMBA y una fuera de cobertura; esta última
  puede coordinar con un vendedor. Revisar el costo y la promoción histórica.
- Elegir Coordinar con el vendedor sin domicilio verificado y confirmar.
  Ver el pedido en ambas listas, sin un cargo automático, sin origen privado
  y sin teléfonos de vendedores ficticios.
- Entrar como administrador y verificar que no existe Configuración en
  Gestión de envíos. Ver detalle, cambio de estado y reseñas.
- Probar un usuario antiguo con domicilio por mapa: la dirección habitual
  permanece visible, pero deberá buscarla otra vez para una nueva cotización.
- Revisar que presentaciones por personas y precios anteriores sigan funcionando.

## Alcance de la revisión

54 pruebas Node, análisis sintáctico de 48 archivos fuente y render React con
datos simulados. Se probó también la Edge Function con un servicio Supabase
y respuestas Georef/ORS simulados, incluidas solicitudes sin sesión, límites,
coordinación sin origen y rechazo de coordenadas aportadas por el navegador.
No se ejecutó SQL contra Supabase real, ni se verificó la respuesta en tiempo
real de Georef, ni se ejecutó Vite build en este entorno. Las pruebas locales
y la validación contra tu proyecto son necesarias antes de publicación.
