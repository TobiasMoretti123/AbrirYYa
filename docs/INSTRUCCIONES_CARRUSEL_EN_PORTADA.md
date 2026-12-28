# Carrusel en la portada

Este ajuste coloca el carrusel en la columna derecha, en lugar de la ilustración del logo grande. Conserva el tamaño, el texto, el saludo, los botones, Instagram y los beneficios del diseño anterior. En celular aparece debajo del texto. El logo de navegación permanece intacto. Instagram sigue eliminado de Sobre nosotras.

Extraé este ZIP en la raíz del proyecto, respetando las carpetas, y reemplazá los archivos. Si editaste manualmente textos o saltos de línea, conservá esos cambios al reemplazar Dashboard.jsx o SobreNosotros.jsx. Ejecutá `npm run dev`.

No modifica Supabase, App.css, App.jsx, Menu.jsx ni las dependencias. El carrusel conserva las fotos reales del catálogo, nombres sin precios, avance automático de cinco segundos y controles manuales.

Pruebas: `node --test tests/carrusel-inicio.test.mjs`. Se verificaron los tests y el render simulado. Queda pendiente la comprobación visual con las fotos de tu catálogo en tu navegador.
