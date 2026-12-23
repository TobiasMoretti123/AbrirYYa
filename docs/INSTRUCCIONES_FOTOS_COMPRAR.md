# Abrir Y Ya — Comprar, mezclas y fotos uniformes

Este parche acumulativo contiene la tienda unificada y los cambios administrativos anteriores. Extraé el ZIP en la carpeta del proyecto que contiene package.json y aceptá reemplazar los archivos. Conservá el .env.local y los archivos no incluidos.

## Cambios visuales

- Para clientes, el menú y el encabezado de Productos ahora dicen Comprar. El botón de Inicio y la indicación del carrito usan el nombre Comprar. Para administradores, la vista de tienda conserva el nombre Productos.
- La categoría de mixes muestra Mezclas listas para cocinar en la tienda; las tarjetas muestran Mezcla y la administración usa las etiquetas Mezcla/Mezclas. Los formularios y filtros continúan usando internamente la categoría mix y el corte Mix. No se renombran los productos individuales que ya cargaste ni sus registros históricos.
- Las miniaturas usan un marco 4:3 uniforme, con object-fit: cover y centrado. Ocupan toda la superficie sin deformar la foto ni agregar márgenes por su proporción. Algunas fotos verticales u horizontales tendrán un recorte; pulsá sobre la imagen para verla completa en un modal con cruz y botón Cerrar. Las fotos originales de Supabase Storage no se editan.
- Las fotos de referencia y la falta de fotos conservan sus avisos. Si una imagen contiene bordes en blanco en el propio archivo, CSS no puede eliminarlos selectivamente.
- Se mantiene el flujo de cantidades, descuentos, carrito, cotización y confirmación.

## Prueba local

```powershell
npm run dev
node --test tests/*.test.mjs
npm run build
```

Entrá como cliente, verificá que Comprar figure en Inicio y en el menú, filtrá Mezclas listas para cocinar y probá imágenes verticales, horizontales y sin foto. Al pulsar una miniatura debe abrirse la imagen completa sin modificar la compra. Cerrá el modal y comprobá que la selección de peso, corte y cantidad sigue intacta. Revisá los formularios de administración y las etiquetas de mezclas.

No se necesitan cambios de Supabase, migraciones, nueva carga de imágenes ni dependencias. Se validaron 38 pruebas unitarias, sintaxis de 40 archivos JS/JSX y renderizado React de Comprar, la nueva categoría y el modal de foto. La prueba visual en navegador y el build deben comprobarse localmente antes de publicar. Esta guía prevalece sobre las instrucciones anteriores relativas a nombres de menú y recorte de fotos.
