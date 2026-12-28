# Inicio compacto y carrusel

Este parche se basa en la versión acumulada con el cambio de menú por logo, Instagram en Inicio y gestión de costos de envío.

## Aplicar

1. Hacé una copia de los archivos de tu proyecto.
2. Extraé el ZIP en la raíz del proyecto (la carpeta que contiene package.json), conservando las carpetas.
3. Reemplazá Dashboard.jsx y SobreNosotros.jsx. Si cambiaste manualmente los textos o los saltos de línea de los títulos, conservá esos ajustes al aplicar los nuevos archivos.
4. Ejecutá `npm run dev`, iniciá sesión y probá la portada. Para compilar: `npm run build`.

No necesita una migración SQL, nuevos paquetes, claves ni cambios en Supabase. No reemplaza App.css, App.jsx, Menu.jsx ni el backend.

## Cambios

- Inicio más compacto, con el carrusel a la derecha y tres beneficios debajo. En pantallas chicas se apila y permite desplazamiento natural.
- Hasta ocho productos activos con fotos reales del catálogo, elegidos prioritariamente entre acelga, ajo, apio, batata, berenjena, brócoli, cebolla, cebolla de verdeo y zapallo. Si faltan, se completan con otros productos activos con foto.
- Solo aparece el nombre de cada producto. No se muestran precios, cortes, pesos ni botones de compra sobre las fotos.
- Pasa automáticamente cada 5 segundos; también se puede avanzar, retroceder y pausar. Se detiene mientras se interactúa con el carrusel y respeta la preferencia de movimiento reducido.
- Si falla una foto se omite; si no hay fotos o el catálogo no está disponible, aparece un mensaje alternativo.
- Se quitó el bloque de Instagram de Sobre nosotras. El acceso sigue visible en Inicio.

## Comprobaciones

Ejecutar `node --test tests/*.test.mjs` desde la raíz si ya conservás las pruebas anteriores. Para ejecutar solamente las nuevas: `node --test tests/carrusel-inicio.test.mjs`.

Se verificaron las pruebas de datos y el renderizado React con datos simulados. No se pudo ejecutar una comprobación visual en navegador en este entorno ni consultar las fotos reales de tu Supabase. Comprobá el resultado con los datos de tu app, especialmente a 1366 × 768 y en celular.
