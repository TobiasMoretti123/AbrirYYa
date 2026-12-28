# Carrusel pequeño en Sobre nosotras

Este parche sustituye los tres emojis de verduras en la sección «Nuestro proyecto» por las fotos de los productos activos del catálogo. Conserva los textos, la foto de Mónica y Karina y el resto del diseño. La misma lógica del carrusel de Inicio se reutiliza en modo solo imágenes, sin nombre, precio, contador ni botones. Avanza cada cinco segundos, se detiene al pasar el puntero y respeta la preferencia de movimiento reducido. Si no hay fotografías disponibles muestra una leyenda alternativa.

Extraé el ZIP en la carpeta de tu proyecto que contiene package.json. Conservá las carpetas y aceptá reemplazar los archivos. Si habías editado textos de SobreNosotros.jsx, mantené esos cambios al reemplazarlo. Ejecutá `npm run dev`.

El carrusel de Inicio conserva sus controles. No requiere cambios en Supabase, dependencias, SQL ni App.css. Es necesario tener aplicado el parche anterior del carrusel de Inicio; este ZIP también incluye su utilidad de selección de imágenes.

Pruebas: `node --test tests/carrusel-inicio.test.mjs`. Comprobá el resultado visual con las fotografías de tu catálogo.
