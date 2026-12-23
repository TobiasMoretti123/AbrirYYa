# Abrir Y Ya — ventanas modales unificadas

## Instalar
Este parche parte del archivo AbrirYYa(5).zip que compartiste. Extraer dentro de la carpeta AbrirYYa (donde está package.json), aceptando reemplazar los archivos indicados. Solamente se incluyen cambios de frontend. No se modifican Supabase, las migraciones, el cálculo de envíos, las credenciales, el repositorio Git ni Cloudflare.

```powershell
npm run dev
npm run build
```

No hay dependencias nuevas ni hace falta ejecutar SQL o desplegar Edge Functions.

## Cambios
- Modal reutilizable con encabezado, cruz de cierre, Escape, fondo bloqueado y acciones inferiores siempre accesibles.
- Alta y edición de usuarios, productos, mixes y ofertas. Las ofertas existentes permiten modificar el porcentaje sin alterar su estado ni las presentaciones vinculadas.
- Confirmaciones de eliminación de usuarios, desactivación de productos o mixes, activación/desactivación de ofertas, cambios masivos de precios, cambios de estado/eliminación de pedidos y recarga/salida de configuración de envíos.
- Carrito con el mismo encabezado y cruz, total y acciones de compra visibles abajo.
- En productos, cortes y precios agrupados, imágenes seleccionables por corte (los archivos elegidos se conservan al cambiar la selección).
- En dispositivos estrechos se reorganiza el formulario. Si hay muchos campos o productos, sólo se desplaza el cuerpo del modal para evitar dejar controles inaccesibles.

## Comprobaciones locales sugeridas
1. En una pantalla de escritorio, abrir la edición y alta de productos con varios cortes. Confirmar que el nombre, cortes, precios, disponibilidad, selector de imagen y acciones se vean sin desplazamiento siempre que la altura lo permita.
2. Elegir varias imágenes cambiando el selector de corte; comprobar que se conservan, guardar el producto y verificar el catálogo. Probar quitar una imagen.
3. Probar la cruz, Cancelar y Escape; verificar que no guardan cambios y que el foco retorna al botón de apertura. Mientras se guarda, el cierre y los campos quedan bloqueados.
4. Editar o crear un cliente y administrador. Probar errores de correo, teléfono y contraseña, y el flujo de eliminación.
5. Crear y editar un mix, incluyendo imagen y precios. Probar desactivación.
6. Crear una oferta, modificar el porcentaje de una existente y verificar su estado. Probar confirmación de precios masivos.
7. Cambiar el estado de un pedido, cancelar con motivo y eliminar uno cancelado. Revisar el historial de reseñas.
8. Abrir el carrito como cliente con varios productos, comprobar promoción y cotización, verificar que el total y Confirmar compra queden visibles. Comprobar que el mapa siga accesible cuando se desplaza el contenido.
9. Verificar todos los modales en el celular; el encabezado y las acciones deben permanecer visibles mientras el cuerpo puede desplazarse.

## Validación realizada
Se transpilaron los 35 archivos JS/JSX con Babel sin errores, se validó la estructura HTML del componente Modal con React (encabezado, botón de cierre, formulario, pie de acciones, estado ocupado y mensajes de error), y pasaron las 10 pruebas unitarias existentes de envíos.
No se pudo efectuar el build de Vite ni verificar visualmente en un navegador en este entorno: faltan las dependencias nativas para Linux y el ejecutable de Chromium no está disponible. Realizar las comprobaciones anteriores en el entorno local antes de publicar.
