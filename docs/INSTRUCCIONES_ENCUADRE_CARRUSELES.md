# Encuadre de fotografías uniforme

Antes, la tienda utilizaba tarjetas con marco de aspecto 4:3 y las fotos se centraban dentro de ese marco. Inicio tenía un marco de altura variable, más ancho, y Sobre nosotras otro de 3:2. Además, el contenedor del spinner podía permitir que una imagen de alta resolución influyera en el tamaño real de la foto.

Ahora ambos carruseles usan un marco 4:3, el mismo posicionamiento absoluto dentro de ese marco y el recorte centrado de la tienda (`object-fit: cover; object-position: center`). Las fotos mantienen su proporción y llenan el marco sin estirarse ni dejar bandas. El carrusel de Inicio puede verse un poco más alto para mantener la proporción; el ancho y el resto de la portada se conservan. En celular el marco también sigue siendo 4:3.

Si la foto de origen es la misma que la de la tarjeta (mismo corte y producto), su encuadre debe coincidir. Si una foto está descentrada desde el origen, mostrarla completa requeriría otra política de encuadre o una foto nueva.

## Aplicación

Extraé el ZIP sobre la raíz del proyecto y reemplazá únicamente los archivos incluidos. Los cambios funcionales de los carruseles, spinners y selección de productos permanecen iguales. No requiere SQL, dependencias ni cambios de Supabase.

Ejecutá `npm run dev` y comprobá el ajo en Inicio y otros productos en ambos carruseles. Prueba automatizada: `node --test tests/carrusel-inicio.test.mjs`.
