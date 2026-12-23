# Abrir Y Ya — Ingredientes y aviso del carrito

Parche acumulativo basado en la versión Sobre Nosotras. Extraé el ZIP en la raíz de tu proyecto, respetando las carpetas y reemplazando sus archivos de igual nombre.

- En Comprar, el botón Ingredientes abre un diálogo con la lista completa y una cruz para cerrar. No desplaza el peso, la cantidad ni el precio de otras tarjetas.
- El aviso al agregar productos aparece abajo a la derecha (también adaptado al celular), dura 2 segundos y muestra el nombre, corte si corresponde, unidades agregadas y presentación (peso o personas). Una nueva adición reinicia el tiempo del aviso; al salir de Comprar desaparece.
- Se conserva el aviso de pedido confirmado y las validaciones, precios y datos del carrito. No hay migraciones de Supabase ni nuevas dependencias.
- No se reemplaza App.css ni Dashboard.jsx: se conservan tus ajustes de diseño y textos. Los estilos nuevos están en src/styles/tienda-avisos.css, importado desde Productos.jsx.

## Comprobación local
1. Ejecutá npm run dev.
2. En Comprar, abrí los ingredientes de distintas mezclas y verificá la alineación.
3. Agregá dos unidades de un vegetal de 250 g, y una mezcla para 2 o 4 personas. Comprobá el contenido del aviso y que se quite a los 2 segundos.
4. Agregá otra unidad y navegá de inmediato a otra página: el aviso de adición no debe aparecer allí. Confirmá que el carrito mantiene las unidades.
5. Opcional: node --test tests/*.test.mjs y npm run build.

Verificación realizada: 69 pruebas unitarias aprobadas, renderizado de componentes React y análisis sintáctico JSX. No se realizó un despliegue ni una prueba visual en navegador conectado a tu base.
