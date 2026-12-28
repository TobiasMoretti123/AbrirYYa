# Inicio original con carrusel

Este parche reemplaza el diseño compacto. Recupera el hero, logo y textos, tamaños y espacios de la versión anterior. El carrusel queda como sección independiente entre la portada y Beneficios. Instagram permanece en Inicio, y se elimina de Sobre nosotras.

Extraé el ZIP en la raíz de tu proyecto (donde está package.json), respetando las carpetas. Aceptá reemplazar los archivos. Si habías editado manualmente el texto de Dashboard.jsx o SobreNosotros.jsx, conservá esas ediciones al reemplazarlos. Para probar, ejecutá `npm run dev`.

Si habías aplicado el ZIP compacto, podés dejar el archivo src/styles/portada-compacta.css: ya no se importa. El estilo del carrusel ahora está en src/styles/portada-carrusel.css.

Se utilizan hasta ocho productos activos con fotos del catálogo; únicamente se muestra el nombre, sin precio. El carrusel avanza cada cinco segundos y permite pausa y navegación manual.

No cambia App.jsx, Menu.jsx, App.css ni Supabase. No requiere SQL ni dependencias nuevas.

Pruebas: `node --test tests/carrusel-inicio.test.mjs`. Las pruebas de la versión acumulada incluyen la restauración del hero y las tarjetas originales. El resultado visual con fotos de producción no se ha verificado en navegador.
