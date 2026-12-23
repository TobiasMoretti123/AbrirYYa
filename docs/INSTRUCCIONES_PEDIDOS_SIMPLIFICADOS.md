# Pedidos simplificados y carrito sin duplicados

Parche incremental para la versión AbrirYYa_Perfil_Pedidos_Compactos.zip.
Reemplazar únicamente los cuatro archivos de código incluidos, respetando sus rutas; no contiene migraciones ni cambios en Supabase.

1. Guardar una copia del proyecto.
2. Extraer el ZIP en la raíz y aceptar los reemplazos.
3. Ejecutar npm run dev y luego npm run build antes de publicar.

## Cambios
- Comprar: se elimina definitivamente el botón de carrito del encabezado del catálogo. El icono del menú, su contador, las cantidades de los productos y la edición en el carrito se mantienen.
- Mis pedidos: la fecha y hora sustituyen al número en las tarjetas. No se muestra «No registrado» en pedidos antiguos sin modalidad de entrega. La referencia se conserva dentro del detalle y el administrador conserva su numeración habitual.
- Reseñas: no hay botón independiente de consulta en la tarjeta. Se muestra «✓ Reseña realizada» si existe y un texto informativo si está disponible. En el detalle de una compra entregada, el cliente puede dejar o editar calificación y comentario sin abrir otro popup. Los cambios usan la función existente de Supabase y se reflejan localmente tras guardarse. El administrador conserva la consulta sin edición.

## Prueba sugerida
- Abrir Comprar con carrito vacío y con productos: debe haber un solo icono de carrito en el menú, con contador cuando corresponda.
- Probar compra entregada con y sin reseña: abrir detalle, crear/editar una reseña, cancelar una edición y comprobar el indicador de la tarjeta.
- Comprobar que administración sigue mostrando números, detalles y reseñas sin controles de edición.
- Verificar pedidos pendientes y cancelados y sus acciones habituales.

62 pruebas unitarias y comprobaciones de renderizado React con datos simulados aprobadas. No se pudo ejecutar el navegador Chromium ni el build completo en este entorno; probar la UI y persistencia real desde el proyecto local antes de publicar.
