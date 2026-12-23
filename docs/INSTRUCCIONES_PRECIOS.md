# Abrir Y Ya — actualización masiva de precios y modales unificados

## Instalación (Windows / PowerShell)

1. Hacé una copia de seguridad de tu proyecto o un commit antes de reemplazar archivos.
2. Extraé este ZIP directamente en la carpeta raíz de AbrirYYa (la que contiene `package.json`). Aceptá reemplazar los archivos existentes.
3. Este parche es acumulativo: incluye los archivos del parche Modales Unificados aplicado a AbrirYYa(5).zip y las mejoras de precios. Podés usarlo tanto sobre la última versión enviada como sobre esa versión original. No hace falta instalar el parche anterior otra vez.
4. Conservá tu archivo local `.env.local` y tus demás archivos. No hay dependencias nuevas, migraciones SQL ni funciones de Supabase que desplegar.

En la terminal de la carpeta del proyecto:

```powershell
npm run dev
```

Entrá como administrador y abrí Administración → Actualizar precios.

## Cómo usar

- Elegí porcentaje o importe fijo, la variación (negativa si querés bajar) y el múltiplo de redondeo.
- Marcá un producto por fila. Seleccionar todo el catálogo incluye vegetales y mixes con precios, incluso los inactivos, igual que la operación anterior.
- Usá el buscador (por ejemplo, “zapallo”) o el filtro de categoría. Ninguno descarta la selección anterior. El checkbox del encabezado selecciona o deselecciona únicamente los resultados visibles; Limpiar selección borra toda la selección.
- Peso a visualizar cambia únicamente la comparación en pantalla. Si un producto no tiene esa presentación se muestra “Sin este peso”; los demás pesos siguen incluidos si el producto está seleccionado.
- La tabla muestra precios base, sin aplicar descuentos de ofertas. El precio nuevo se muestra para las filas seleccionadas. El resumen cuenta todos los productos y todas las presentaciones afectadas, independientemente de los filtros.
- Aplicar actualización abre una confirmación con la variación, el redondeo y los pesos incluidos. Cerrar con la cruz, Escape o Cancelar no guarda nada.
- Confirmar es lo único que ejecuta la actualización. Al completar, se recarga el catálogo y se limpia la selección para evitar aplicar la misma suba dos veces.
- Si otro administrador modificó precios o no se pudo confirmar el resultado, recargá el catálogo y revisá la nueva vista previa. No se vuelve a enviar una operación con datos viejos.

## Qué se mantuvo

La función de base de datos `actualizar_precios` sigue siendo la misma: valida permisos de administrador, bloquea las filas mientras compara los precios esperados y guarda la operación en la base de datos. La solicitud contiene todos los pesos de los productos seleccionados, no sólo los visibles. El cálculo conserva los múltiplos de redondeo originales. No se modifican los porcentajes de ofertas, los pedidos históricos, los envíos o las credenciales.

## Pruebas recomendadas antes de publicar

- Seleccionar todo el catálogo, buscar “zapallo” y verificar que el contador global no disminuya; quitar la búsqueda y comprobar que siguen seleccionados.
- Cambiar entre 100 g (si está disponible), 250 g, 500 g y 1 kg; los precios se muestran por peso sin cambiar el contador total.
- Verificar el selector de categoría, el checkbox de selección visible y la opción Solo seleccionados.
- Probar +10%, -10% e importe fijo con redondeo. Intentar un descuento que deje un precio de otro peso en cero: debe bloquear la operación.
- Abrir la confirmación, comprobar el total y cancelar. Hacer una prueba real con un producto de prueba y verificar en Gestión de productos todos sus pesos. Tener presente que el guardado sí cambia los precios de la base conectada.
- Revisar en escritorio y celular la tabla, su encabezado y el pie. En pantallas pequeñas puede ser necesario desplazar la página; el listado dispone de su propio desplazamiento y el pie permanece accesible.
- Verificar los modales de las otras secciones siguiendo `docs/INSTRUCCIONES_MODALES.md`.

```powershell
node --test tests/*.test.mjs
npm run build
```

Validación en el entorno de preparación: 19 pruebas unitarias correctas (9 de precios y 10 de envíos), comprobación de sintaxis de los 37 archivos JS/JSX y renderizado de estructura React de la tabla, selección y confirmación. No se ejecutaron operaciones sobre tu Supabase real. No fue posible ejecutar un build completo de Vite ni comprobar visualmente el navegador aquí, por falta de dependencias nativas y navegador instalado. Hacé la prueba local antes de publicar.

Si todo funciona, podés actualizar GitHub con los comandos habituales:

```powershell
git status
git add src docs tests/precios.test.mjs
git commit -m "Mejorar actualización masiva de precios y modales"
git push origin main
```

Verificá los cambios de git antes de confirmar el commit. Si Cloudflare está conectado a la rama main con despliegue automático, comprobá allí el nuevo despliegue.
