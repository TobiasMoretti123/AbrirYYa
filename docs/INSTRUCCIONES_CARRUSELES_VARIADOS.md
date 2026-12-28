# Carruseles con diferentes productos

Este parche mantiene la selección de Inicio y usa otra colección en Sobre nosotras, sin repetir los IDs ni las rutas de las imágenes elegidas para Inicio. Entre las fotos restantes intercala mezclas listas para cocinar y vegetales, siempre que existan en el catálogo activo. No se muestran nombres, precios ni controles en Sobre nosotras. Si no hay fotos restantes, se muestra el mensaje alternativo en vez de repetir las del otro carrusel.

El marco de Sobre nosotras conserva su proporción y bordes originales. Ahora centra y ajusta la foto completa (`object-fit: contain`), sin estirar ni recortar el producto. Las fotos verticales pueden dejar márgenes laterales en un tono suave de la marca. Si el producto se fotografió descentrado, este ajuste no cambia la composición del archivo original; para centrar el objeto en sí conviene subir una foto mejor encuadrada.

## Aplicar
Extraé el ZIP en la raíz de tu proyecto, respetando las carpetas y aceptando reemplazar los archivos. Este parche requiere las versiones anteriores de los carruseles y los indicadores de carga. Ejecutá `npm run dev`. No requiere cambiar Supabase, añadir dependencias ni reemplazar App.css.

## Pruebas
`node --test tests/carrusel-inicio.test.mjs` verifica la separación de ambas colecciones, mezcla de categorías, ausencia de duplicados y ajuste de fotos. Las fotos reales deben revisarse en tu navegador.
