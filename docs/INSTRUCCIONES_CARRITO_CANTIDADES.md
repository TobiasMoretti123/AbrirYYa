# Abrir Y Ya — Cantidades acumuladas y carrito editable

Parche acumulativo sobre Domicilios y Coordinación (022). Si ya tenés
esa versión instalada, este cambio sólo necesita copiar los archivos de
React, utilidades, estilos y pruebas. No requiere nueva migración SQL ni
volver a desplegar Edge Functions.

## Qué cambia

- En Comprar, la cantidad representa unidades **a agregar**. No se carga la
  cantidad acumulada del carrito en ese campo.
- Ejemplo: Tarta para 2 personas, $4.500 por unidad. Si agregás 5, el carrito
  tiene 5 ($22.500). Si agregás 2 más, tiene 7 ($31.500).
- Al agregar correctamente, la tarjeta vuelve al corte/presentación sugeridos
  y a 1 unidad. Si agregaste la presentación sugerida, sigue seleccionada.
  Esto evita una nueva selección obligatoria para repetir el producto.
  El contador sobre la foto muestra todas las unidades de ese producto
  guardadas, aunque correspondan a varias presentaciones.
- Si hay más de una variante, debajo de la cantidad se indica cuántas unidades
  de la presentación seleccionada hay en el carrito, cuando corresponde.
- En el carrito podés editar la cantidad final con +/− o escribiendo el
  número. Al enfocar el campo se selecciona su valor para reemplazarlo.
  Para eliminar todas las unidades de esa presentación usá el botón de
  papelera. Las cantidades inválidas no se guardan.
- El subtotal de las líneas y el total se recalculan inmediatamente. Si cambia
  el subtotal, la cotización de envío se vuelve a solicitar tras una breve
  espera. Confirmar compra queda deshabilitado mientras no haya una cotización
  válida para el subtotal actual.
- Se conserva la distinción entre pesos, personas y cortes; el máximo
  sigue siendo 99 unidades por variante y 200 líneas diferentes. Agregar
  unidades a una presentación existente usa el precio vigente de la tarjeta
  para toda esa línea. Editarla desde el carrito mantiene su precio unitario;
  el servidor verifica el precio y la disponibilidad al confirmar como antes.

## Cómo instalarlo

Extraé el ZIP dentro de la carpeta del proyecto (donde está package.json)
y aceptá reemplazar los archivos correspondientes. Conservá .env.local y
hacé una copia de los cambios que hayas realizado por tu cuenta. Si ya
ejecutaste las migraciones 021 y 022 y desplegaste la función cotizar-envio,
no las vuelvas a ejecutar. Si aún no instalaste esos cambios, consultá las
instrucciones anteriores incluidas en el parche.

```powershell
npm run dev
node --test tests/*.test.mjs
npm run build
```

## Pruebas sugeridas

1. Agregá 5 unidades de cualquier presentación. La tarjeta vuelve a 1 y
   muestra 5 en carrito. Agregá 2 más y comprobá que ahora muestra 7.
2. Agregá otra presentación del mismo producto. Comprobá que son dos líneas,
   nunca se mezclan sus precios ni cantidades.
3. Abrí el carrito, sumá/restá o escribí una cantidad distinta, verificá los
   subtotales y el contador del catálogo. Eliminá la línea con la papelera.
4. Usá un producto en oferta y verificá que se recalculan descuento y subtotal.
5. Con un domicilio AMBA vigente, cambiá cantidades hasta cruzar el mínimo
   de envío gratuito en una zona promocional. Esperá la nueva cotización.
   Probá también Coordinar con el vendedor.
6. Probá agregar más de 99 de una presentación: no debe superar ese límite.
   Modificar cantidades debe quedar bloqueado durante la confirmación.
7. Confirmá una compra y comprobá que las cantidades se registran correctamente
   en Mis pedidos y Gestión de envíos.

Verificación realizada: 62 pruebas Node, análisis de sintaxis de 48 archivos
fuente y render de React con datos simulados (incluyendo confirmación
deshabilitada al modificar el subtotal). No se ejecutó el build de Vite ni
una compra real contra Supabase; verificá ambos antes de publicar.
