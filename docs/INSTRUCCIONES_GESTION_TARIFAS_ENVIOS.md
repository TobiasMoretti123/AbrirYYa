# Abrir Y Ya — Costos de envío desde Gestión de envíos

## Qué cambia
En Administración → Gestión de envíos, arriba del listado de pedidos, aparece el botón «Configurar costos de envío». Abre un diálogo con el mismo encabezado, cruz, campos y botones de los formularios de administración. Permite modificar tarifa base (ARS), precio por kilómetro (ARS) y mínimo de envío gratis. Incluye ejemplo de un viaje de 10 km, sin aplicar la promoción, para revisar importes.

Los valores se cargan desde la configuración existente de Supabase. No se sobrescriben por defecto ni se reestablecen a $50.000. La promoción continúa limitada a Avellaneda, Lanús y CABA; el resto del AMBA se cobra por distancia. El umbral se puede editar si se desea. Coordinar con el vendedor conserva su funcionamiento. No se habilita un local de retiro ni se modifica el origen privado, horarios o mapa.

El acceso a la tabla config_envios sigue cerrado desde el navegador. Dos RPC comprueban el rol en la base y permiten consultar/editar únicamente los importes. El servidor valida importes no negativos con hasta dos decimales, el mínimo promocional positivo y evita que ambas tarifas sean cero. La versión impide sobrescribir otro cambio concurrente y el trigger existente invalida cotizaciones anteriores cuando se cambian importes. Los pedidos ya registrados conservan su costo histórico.

## Instalación
1. Hacé una copia de seguridad de tu proyecto y de la base según tu procedimiento habitual.
2. Extraé este ZIP en la raíz de AbrirYYa, manteniendo la estructura de carpetas y aceptando reemplazar los archivos incluidos. Es un parche sobre la última versión con recuperación de contraseña. No reemplaza App.jsx, App.css, Dashboard.jsx, ni los archivos de autenticación.
3. En Supabase → SQL Editor → New query, pegá y ejecutá solamente el SQL incluido en supabase/migrations/024_GESTION_TARIFAS_ENVIOS.sql. Presupone las migraciones previas (especialmente 013, 019, 020, 021 y 022). No ejecutes de nuevo migraciones anteriores, ya que podrían reiniciar valores o permisos.
4. Ejecutá npm run dev. Entrá como administrador, abrí Gestión de envíos y el botón Configurar costos de envío.
5. No se necesita redesplegar cotizar-envio ni instalar dependencias: la Edge Function y el procedimiento de compra vigentes ya consultan la tabla y la versión. Antes de publicar, ejecutá npm run build y verificá los cambios con una cuenta de prueba.

## Pruebas sugeridas
- Abrir el formulario: los tres importes deberían ser los que ya tenías en SQL, no los del ejemplo.
- Cambiar temporalmente una tarifa y guardar. Volver a abrir y comprobar que persiste.
- Cliente: no tiene botón ni permiso para leer/modificar las tarifas con las RPC administrativas.
- Probar envío a Avellaneda/Lanús/CABA debajo y encima del mínimo, y a otro partido del AMBA encima del mínimo. Conservar los importes históricos.
- Comprobar una cotización previa a un cambio; el servidor debe rechazarla y requerir cotizar nuevamente. Si hace falta, cerrar y volver a abrir el carrito. Restaurá los importes reales después de probar.
- Probar valores negativos, mínimo cero, más de dos decimales y cambios concurrentes.
- Pruebas unitarias: node --test tests/*.test.mjs
- Opcional, en instancia de pruebas, ejecutar tests/gestion-tarifas-envio.sql en SQL Editor tras 024. Comprueba permisos, versión y fórmula; la transacción termina en ROLLBACK. Requiere un administrador existente.

En esta revisión pasaron 82 pruebas unitarias, verificaciones de render React y análisis sintáctico JSX. No se ejecutó SQL contra tu base real ni un build completo con las dependencias del proyecto. Hacé la prueba de integración antes de publicar.
