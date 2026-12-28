# Indicadores de carga Abrir Y Ya

El parche suma un indicador con un brote y un anillo verde. Usa los estados de cada operación, no esperas artificiales ni una capa global que bloquee la navegación.

## Aplicación
1. Hacé una copia del proyecto.
2. Extraé este ZIP en la carpeta que contiene package.json; conservá las carpetas y reemplazá los archivos que correspondan.
3. Si editaste localmente textos o formularios, conservá tus cambios al comparar los archivos. El parche se basa en la última versión acumulada (carruseles de Inicio y Sobre nosotras).
4. Ejecutá `npm run dev`. Después, `npm run build` para verificar tu build habitual.

No se reemplaza App.css. No requiere dependencias, migraciones ni cambios de configuración de Supabase. No modifica tarifas, permisos o lógica de compra.

## Alcance
- Sesión, login, registro, recuperación/cambio de contraseña y cierre de sesión.
- Productos, usuarios, ofertas, precios, pedidos/envíos, configuración de tarifas y estadísticas.
- Guardados y confirmaciones de los modales, perfil, búsquedas de domicilio y cotización/confirmación del carrito.
- Fotos del catálogo, carruseles, vistas ampliadas, vistas previas de administración, carrito y foto de las creadoras. Las imágenes que aún no están visibles mantienen la carga diferida. Mientras se descargan, conservan su lugar. Si fallan, aparece una alternativa; en el carrusel se salta la foto.
- El carrusel espera que termine de cargar la diapositiva antes de comenzar su intervalo de cinco segundos.
- Las actualizaciones automáticas de pedidos permanecen en segundo plano, sin mostrar un spinner en cada actualización.
- Se respeta la preferencia de movimiento reducido.

El spinner indica una operación pendiente; no garantiza disponibilidad de Supabase. Los errores conservan los mensajes existentes y las listas admiten reintento cuando corresponde. Si una conexión permanece pendiente, el indicador sigue visible mientras la petición siga activa.

## Verificación
Ejecutá `node --test tests/*.test.mjs`. Se verificó la sintaxis JSX y el render simulado de los carruseles e indicadores. La prueba visual y la conexión a Supabase de producción quedan pendientes en tu entorno.
