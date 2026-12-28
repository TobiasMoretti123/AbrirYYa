# Abrir Y Ya — Inicio e Instagram

- Al iniciar sesión o registrarse con una sesión válida se abre Inicio. Si el registro requiere confirmar el correo, se mantiene el flujo anterior.
- Se quita Inicio del conjunto de enlaces del menú de clientes y administradores. El logo y el nombre Abrir Y Ya (arriba a la izquierda) vuelven al Inicio y cierran el menú.
- Se mueve el acceso @abrir.yya a la portada, debajo de Comprar/Nuestra historia y el saludo. El enlace abre el Instagram del emprendimiento en una pestaña nueva. Se elimina el bloque anterior al final de la página.
- Los estilos nuevos se encuentran en src/styles/inicio-redes.css. No se modifica App.css, SobreNosotros.jsx ni la lógica de envíos o contraseñas.

## Instalar
Extraer el ZIP en la raíz del proyecto sobre la última versión (Gestión Costos Envío y Recuperación Contraseña).
Si editaste manualmente los textos de src/pages/Dashboard.jsx, CONSERVALOS: en lugar de reemplazar ese archivo completo, copiá desde el Dashboard del parche el bloque <a className="hero-instagram">...</a> después del saludo, agregá el import de ../styles/inicio-redes.css al comienzo, y eliminá el anterior <section className="home-cta">...</section> que enlazaba a Instagram.
No requiere SQL ni dependencias nuevas.

Ejecutá npm run dev y probá iniciar sesión, volver al Inicio con el logo y abrir Instagram, en móvil y escritorio, tanto para cliente como administrador.
Se aprobaron 85 pruebas automatizadas, las comprobaciones de render de React y navegación del logo simulada. No se ejecutó build completo ni prueba visual en navegador.
