# Abrir Y Ya — listados administrativos y detalle de compras

## Instalación

Este ZIP es acumulativo: incluye Modales Unificados, Actualización masiva de precios, Catálogo/Listados Unificados y esta actualización. Se basa en AbrirYYa(5).zip y en los parches anteriores.

1. Hacé una copia de seguridad o un commit del proyecto.
2. Extraé los archivos en la carpeta raíz de AbrirYYa, donde está package.json, y aceptá reemplazar archivos.
3. Conservá tu .env.local, otros archivos y las configuraciones de Supabase y Cloudflare.
4. Ejecutá `npm run dev`.

## Gestión de envíos

- La pestaña Pedidos tiene una tabla con desplazamiento interno y encabezado fijo, como los listados de usuarios y productos.
- Los contadores por estado, búsqueda, filtros y actualización quedan fuera del área desplazable.
- Ver pedido abre un diálogo con datos del cliente, dirección, método de entrega, ubicación (si está disponible para el administrador), productos, cantidades, precio unitario, subtotales y total histórico.
- Si corresponde, también muestra motivo de cancelación y reseña.
- El total y el botón Cerrar quedan en el pie del modal. La cruz y Escape también cierran la ventana.
- No se despliega una fila debajo del pedido. Cerrar conserva los filtros.
- Los cambios de estado, cancelaciones, eliminación/ocultamiento de pedidos cancelados, permisos y configuración de envíos mantienen su lógica anterior.
- El cliente mantiene el seguimiento visual de sus pedidos y su formulario de reseña; Ver detalle de la compra abre el mismo diálogo, sin el enlace administrativo a la ubicación.

## Gestión de ofertas

- Tabla compacta con encabezado fijo, búsqueda por nombre del vegetal/mix, filtros de estado y peso, contador de ofertas.
- Se ven el descuento, precio base y precio resultante de la oferta (si está inactiva, el resultado es sólo la referencia de lo que aplicaría al activarla).
- Crear, modificar, activar/desactivar conservan las mismas operaciones en Supabase y las ventanas de confirmación anteriores.

## Pruebas locales antes de publicar

```powershell
node --test tests/*.test.mjs
npm run dev
npm run build
```

Como administrador, probar buscar pedidos, filtrar estados, abrir y cerrar el detalle con la cruz, Escape y Cerrar; verificar un envío pago, uno gratuito, un retiro, una cancelación y una compra entregada con reseña. Confirmar que el total corresponde al valor histórico. Probar cambio de estado con un pedido de prueba y verificar que el motivo de cancelación siga siendo obligatorio. Abrir configuración de envíos y comprobar que no cambió.

Como cliente, verificar que el seguimiento permanezca visible, que el detalle se abra en un modal y que la reseña siga funcionando. Probar las ofertas con distintos pesos; crear, modificar y desactivar una oferta de prueba. En escritorio y celular, revisar las tablas desplazables, los filtros y los modales; en dispositivos pequeños puede ser necesario desplazar la tabla horizontalmente o la página si falta altura.

Validación realizada: 29 pruebas unitarias (incluidas las anteriores), sintaxis de 39 archivos JS/JSX y estructura renderizada de pedidos de administrador/cliente, detalle, reseñas, filtros de ofertas y las pantallas anteriores. No se ejecutaron cambios en Supabase real; el build completo de Vite y la comprobación visual en navegador deben hacerse localmente. No se necesitan nuevas dependencias, SQL ni despliegues de Edge Functions.

Las guías de los parches anteriores siguen incluidas como referencia.
