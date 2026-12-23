# Abrir Y Ya — Presentaciones por peso o por personas

Este parche acumulativo amplía el último ZIP de Comprar / Mezclas / Fotos.
No crea otra clase ni categoría de producto: las tartas siguen siendo mezclas
(categoría interna `mix`). Los vegetales y mezclas actuales mantienen sus
pesos, sus precios, sus imágenes y sus identificadores.

## Antes de actualizar

1. Hacé una copia de tu proyecto y de la base de datos. Si la beta ya está
   publicada, suspendé el acceso temporalmente y pedí cerrar las pestañas
   abiertas; el catálogo antiguo no entiende las nuevas presentaciones.
2. Confirmá que ya ejecutaste las migraciones hasta
   `020_CONFIGURACION_ENVIOS.sql`. No vuelvas a ejecutar las migraciones
   anteriores ni los INSERT de ejemplo.
3. En Supabase → SQL Editor → New query, pegá **todo** el archivo
   `supabase/migrations/021_PRESENTACIONES_FLEXIBLES.sql` y ejecutalo una vez.
   Está dentro de una transacción. Si hay un error, no ejecutes partes sueltas:
   detené la actualización y revisá el mensaje; el cambio se revierte si falla.
   No se necesitan nuevas Edge Functions ni API keys.
4. Extraé el ZIP en la carpeta de tu proyecto (la que contiene package.json),
   aceptando reemplazar los archivos. No borres otros archivos ni tu .env.local.
   Este es un parche, no un proyecto completo. Las instrucciones de este
   documento prevalecen sobre las anteriores si hay alguna contradicción.
5. Ejecutá:

   ```powershell
   npm run dev
   node --test tests/*.test.mjs
   npm run build
   ```

   La versión de producción sólo debe publicarse cuando termines las pruebas.

## Cómo cambiar una tarta existente

1. Iniciá sesión como administrador, entrá a Gestionar productos y buscá la tarta.
2. Seleccioná Modificar.
3. Cambiá Tipo de presentación de Por peso a Por personas.
4. Aparecen 2 y 4 personas como sugerencias. Ingresá el precio real de cada
   presentación. No se convierten automáticamente los precios de 250/500 g a
   personas; la correspondencia no se puede conocer.
5. Usá + Agregar presentación o la cruz de cada fila para sumar/quitar tamaños.
   Se permite desde 1 hasta 50 presentaciones diferentes por producto (personas
   enteras de 1 a 1000, pesos enteros en gramos de 1 a 1000000). Podés usar
   solamente 2, solamente 4, 2/4/6, o cualquier combinación admitida.
6. Guardá. El formulario conserva los datos que tenías si volvés a cambiar de
   tipo antes de guardar. Tras guardar, las presentaciones omitidas se retiran
   del catálogo sin borrar sus registros. Los pedidos ya hechos no cambian;
   las ofertas de las variantes retiradas se desactivan, las de las conservadas
   mantienen el descuento. Si un cliente tenía una variante retirada en el
   carrito, deberá retirarla y seleccionar la nueva.

## Pruebas de aceptación

- Abrí Comprar como cliente. En la tarta debe decir Personas y Para 2 personas /
  Para 4 personas en vez de 250 g. Seleccioná cada opción y probá cantidades.
  Ejemplo ilustrativo: 4 personas a $8000 × 2 unidades = $16000 de productos.
- Revisá que los vegetales normales sigan mostrando gramos/kilos, cortes e imágenes.
- Confirmá un pedido de cada tipo, probá envío y retiro, revisá el detalle de
  ambos en la vista de administrador y de cliente. Un pedido anterior debe
  seguir mostrando sus gramos originales. El costo de envío conserva las
  condiciones actuales de AMBA y la promoción geográfica.
- En Ofertas probá aplicar un porcentaje a una presentación por personas y
  comprobá que no afecte las otras. En Actualizar precios elegí la presentación
  a visualizar (gramos o personas), verificá los precios y la confirmación.
  La actualización incluye todas las presentaciones vigentes de los productos
  seleccionados, no las retiradas ni sólo las visibles.
- Comprobá que un cliente no pueda administrar el catálogo. El RPC de guardado
  sigue siendo security invoker, exige es_admin y respeta RLS; la compra
  guarda desde el catálogo la unidad, el tamaño y el precio, no desde el cliente.

## Alcance de la verificación

45 pruebas Node correctas, análisis sintáctico de 41 archivos JS/JSX y render
React con datos simulados (formularios, tienda, carrito, listado de precios,
ofertas y pedidos). No se ejecutó la migración contra el Supabase real ni se
hizo el build de Vite en este entorno. Verificá el SQL en una copia de la base
antes de aplicarlo a producción, sobre todo si hay restricciones personalizadas
en las tablas de productos o pedidos. No se incluye ninguna credencial.
