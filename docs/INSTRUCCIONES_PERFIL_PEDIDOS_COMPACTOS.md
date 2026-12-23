# Acceso al perfil y Mis pedidos compacto

Parche acumulativo sobre AbrirYYa_Carrito_Cantidades.zip.

## Instalación
1. Guardar una copia del proyecto actual.
2. Descomprimir el ZIP sobre la raíz del proyecto y reemplazar los archivos.
3. Desde la raíz ejecutar `npm run dev` y probar con un cliente.
4. Antes de publicar, ejecutar `npm run build` en la computadora del proyecto.

Los únicos archivos de código modificados en esta entrega son:
- src/components/Menu.jsx
- src/pages/GestionEnvios.jsx
- src/App.css

No requiere migraciones ni redeploy de Edge Functions si ya se instaló la versión anterior (incluidas las migraciones 021 y 022). El ZIP conserva los archivos de los parches anteriores; para una versión más vieja consultar sus instrucciones.

## Comprobaciones
- No hay acceso «Mi perfil» en el menú principal del cliente; el nombre y la dirección abren el perfil. Sin dirección se muestra «Agregar domicilio».
- El administrador sigue viendo su rol y sus accesos habituales.
- Mis pedidos muestra tarjetas compactas: dos columnas en PC, una en pantallas angostas; filtros y contador fuera de la zona desplazable.
- Los iconos del progreso, el importe histórico, el detalle, los motivos de cancelación y la eliminación con confirmación se mantienen.
- Abrir, enviar y editar reseñas en un diálogo. Verificar que el administrador vea la calificación.
- En pantallas muy bajas puede haber desplazamiento adicional para mantener los controles accesibles.

## Validación
62 pruebas unitarias aprobadas y renderizados React con datos simulados; se verificaron estados, detalles, menú, reseñas y compatibilidad visual estructural. No se pudo ejecutar Chromium ni el build completo en el entorno de preparación. Verificar la interfaz real y las operaciones con Supabase desde el proyecto local antes de publicar.
