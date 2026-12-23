# Abrir Y Ya — catálogo unificado y listados compactos

## Instalación

Este parche es acumulativo. Parte de AbrirYYa(5).zip y contiene los cambios de Modales Unificados, Actualización masiva de precios y esta actualización. Si ya instalaste los parches anteriores, simplemente reemplazá los archivos incluidos.

1. Hacé una copia de seguridad o commit de tu proyecto.
2. Extraé el ZIP en la raíz del proyecto (donde está package.json).
3. Aceptá reemplazar los archivos existentes. Conservá tu .env.local, las dependencias, las migraciones y otros archivos no incluidos.
4. Ejecutá `npm run dev` y entrá con un administrador.

## Gestión de productos

En Administración → Gestionar productos verás vegetales y mixes juntos, con nombre, tipo, presentación, precio base desde, estado y acciones. La opción separada Gestionar mixes desaparece del menú administrativo; los enlaces anteriores a esa sección llevan al catálogo unificado. En la tienda del cliente se conservan las pantallas de compra de vegetales y mixes.

- Usá el buscador por nombre o ingredientes y los filtros de tipo y estado.
- Nuevo vegetal abre el formulario con cortes, imágenes por corte y cuatro pesos (100, 250, 500 y 1000 g).
- Nuevo mix abre el formulario de ingredientes, imagen y tres pesos (250, 500 y 1000 g).
- Modificar abre el formulario correspondiente al tipo del elemento. No convierte un tipo en otro.
- Desactivar retira el elemento de la venta sin borrar el registro, como antes. Podés reactivarlo modificándolo.
- El contador inferior indica cuántos registros se muestran sobre el total. Desplazá sólo la tabla para ver los demás.

## Gestión de usuarios

El buscador admite nombre, apellido, email, teléfono, dirección y rol. El filtro distingue clientes y administradores. Los datos de nombre/email y contacto se agrupan para que la tabla ocupe menos espacio. El botón Agregar usuario y los filtros quedan fuera del desplazamiento del listado.

Los permisos y formularios de usuarios no se modificaron. Continúa bloqueada la eliminación de la propia cuenta. El listado muestra el encabezado fijo mientras se desplaza su contenido. En pantallas estrechas se puede desplazar la caja horizontalmente y, si la altura no alcanza, también la página; no se ocultan campos.

## Verificación local

```powershell
node --test tests/*.test.mjs
npm run dev
npm run build
```

Verificá:
- Que el menú administrativo sólo tenga una entrada de productos y que la tienda mantenga sus dos entradas.
- Que la tabla muestre ambos tipos, se pueda buscar, filtrar y desplazar sin perder los controles.
- Que crear, modificar y desactivar tanto un vegetal como un mix funcione y que sus imágenes y pesos se mantengan; usá productos de prueba.
- Que editar y crear clientes y administradores, filtrar por rol y actualizar la lista siga funcionando.
- Que la actualización masiva de precios y las ofertas funcionen como antes.
- Que los listados y modales se vean correctamente en escritorio y celular.

No hay dependencias nuevas, cambios de SQL, cambios de credenciales ni despliegues de funciones de Supabase. Se mantiene el RPC guardar_producto para vegetales y guardar_mix para mixes, con las mismas reglas de base de datos.

Validación realizada durante la preparación: 24 pruebas unitarias aprobadas, sintaxis de 39 archivos JS/JSX y estructura renderizada con React de los listados, filtros, modal de mixes y acceso de usuarios. El build completo de Vite, la revisión visual en navegador y la prueba contra Supabase real quedan pendientes en tu equipo.

Las instrucciones anteriores están incluidas como referencia. Esta guía reemplaza la indicación de entrar a Gestionar mixes por separado.
