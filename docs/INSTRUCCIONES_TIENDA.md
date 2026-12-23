# Abrir Y Ya — tienda unificada y compra rápida

## Instalación

Este parche es acumulativo. Contiene Modales Unificados, Actualización masiva de precios, Listados Unificados, Gestión de envíos/ofertas y la tienda rediseñada, a partir de AbrirYYa(5).zip.

1. Guardá un backup o commit de tu proyecto.
2. Extraé el ZIP en la carpeta raíz de AbrirYYa, donde se encuentra package.json, y aceptá reemplazar los archivos.
3. Conservá tu .env.local y demás archivos. No hay dependencias nuevas ni cambios de SQL o Edge Functions.
4. Ejecutá `npm run dev` e ingresá como cliente.

## Tienda

- El menú muestra Productos en lugar de Productos y Mixes como páginas separadas. Los antiguos enlaces a mixes apuntan al catálogo único. La gestión de administrador conserva el catálogo unificado anterior.
- Buscador por nombre, ingredientes o corte. Filtros: Todos, Vegetales, Mixes, Ofertas.
- Cuatro columnas en escritorio ancho, tres en pantallas intermedias y dos en la mayoría de celulares. En pantallas muy estrechas se usa una columna. En escritorio el catálogo tiene desplazamiento interno; en celular se desplaza la página.
- Las fotos existentes del catálogo se muestran completas, sin forzarlas a un recorte. Si no hay foto del corte elegido se indica que la foto es de referencia, o se muestra un aviso de imagen no disponible.
- Cada tarjeta comienza con una presentación disponible: prioriza una foto y el primer peso disponible dentro del corte elegido; en Ofertas prioriza una presentación con descuento. Si al entrar ya hay una variante del producto en el carrito, se prioriza esa variante (en el filtro Ofertas, sólo si está ofertada).
- Seleccioná corte y peso, elegí entre 1 y 99 unidades usando los botones o escribiendo el número, y mirá el precio total de esa presentación antes de pulsar Agregar al carrito.
- Las cantidades de una presentación ya seleccionada se modifican en su tarjeta: elegí la nueva cantidad y pulsá Actualizar carrito. La nueva cantidad reemplaza la anterior; no se duplica el renglón ni se suma otra vez por error.
- La selección de corte y peso se mantiene después de agregar para que puedas corregirla rápidamente. Cambiar de corte mantiene el peso si está disponible. Los ingredientes del mix se consultan en su propio desplegable.
- La tarjeta indica cuántas unidades del producto hay en el carrito (sumando sus presentaciones). El botón Ver carrito muestra el subtotal de los productos.

## Carrito

Ahora es un resumen de compra: muestra cantidades, precios por unidad, subtotales y descuentos. Se eliminan los controles +/− dentro del carrito. Podés quitar una presentación o pulsar Seguir comprando para volver a Productos y modificar su cantidad allí.

El carrito continúa calculando el costo de envío o retiro con la función cotizar-envio existente y sumándolo al subtotal. No altera el precio de los productos seleccionados. Los descuentos se redondean a centavos con la misma regla que PostgreSQL. Se conservan los límites del servidor (99 unidades por presentación y 200 presentaciones por carrito).

Supabase sigue validando disponibilidad, precios, permisos, cotización e inscripción del pedido al confirmar. No se cambian la cobertura del AMBA, el mínimo promocional, las condiciones de envío gratis ni los datos históricos.

## Validación recomendada

- Buscar un producto y un mix. Filtrar por Ofertas y confirmar el descuento de la presentación elegida.
- Verificar las fotos y cambiar el corte y peso. Probar una variante sin fotografía propia.
- Elegir tres unidades de un producto, comprobar el total, agregarlo y confirmar que el carrito muestra tres. Volver a la tarjeta y actualizar a cinco: debe mostrar cinco, no ocho. Agregar otro corte/peso del mismo vegetal y verificar que sea una línea independiente.
- Probar cantidades 0, 100, decimales y vacías: no deben poder guardarse. Probar una oferta con descuento y centavos.
- Abrir el carrito, quitar una línea, volver a Productos, modificar cantidades, volver a abrirlo y confirmar que se actualiza la cotización.
- Confirmar un pedido de prueba y verificar el detalle histórico desde el administrador. Comprobar que el administrador sigue sin poder agregar productos.
- Revisar el catálogo en escritorio y celular.

```powershell
node --test tests/*.test.mjs
npm run build
```

Validación realizada durante la preparación: 37 pruebas unitarias aprobadas, sintaxis de 40 archivos JS/JSX, renderizado de estructura React de la tienda, cantidades, ofertas, carrito sin modificación de cantidades y pantallas anteriores. No se pudo hacer el build completo ni una comprobación visual real en este entorno; realizar las pruebas locales antes de desplegar. No se ejecutaron pedidos ni modificaciones contra tu Supabase real.

Las guías anteriores se conservan para las pantallas correspondientes; esta guía reemplaza las instrucciones anteriores sobre las pestañas separadas de vegetales/mixes en la tienda y el ajuste de cantidades en el carrito.
