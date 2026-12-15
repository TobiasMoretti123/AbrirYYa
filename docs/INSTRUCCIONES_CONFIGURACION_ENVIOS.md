# Abrir Y Ya — gestión de envíos integrada

## Qué cambia
El acceso independiente a Configuración de envíos desaparece de Administración.
En **Administración → Gestión de envíos** hay dos secciones: **Pedidos** (la lista anterior) y **Configuración** (tarifas, origen, mapa, métodos de entrega y política promocional). Los clientes conservan Mis pedidos sin el acceso a configuración.

- La cobertura se mantiene en CABA y los 40 partidos del AMBA.
- La promoción se limita a Avellaneda, Lanús y CABA.
- El mínimo inicial sigue siendo $50.000. Ahora se puede cambiar desde el formulario, sin volver a desplegar la app.
- El carrito lee el mínimo desde Supabase y recibe el valor usado en la cotización. La fórmula SQL usa la misma configuración al cotizar y al crear el pedido.
- Los cambios invalidan cotizaciones previas usando el trigger version_envios. No se recalculan pedidos históricos.
- La vista previa de tarifas se puede desplegar. Se conserva el mapa y las tarifas ya guardadas.
- No se agrega otra dependencia npm ni se modifica el registro, otros roles, las claves o las imágenes.
- Se conserva RLS: sólo los administradores pueden editar config_envios. La función autenticada minimo_envio_gratis expone exclusivamente el importe promocional, no la dirección privada ni otras tarifas.

## Cómo instalar
Este ZIP es un parche acumulativo sobre AbrirYYa_Beta.zip más el parche AbrirYYa_Envios_AMBA.zip. Si editaste los mismos archivos desde esa versión, compará los cambios antes de sobrescribir.

1. Hacé una copia de seguridad del proyecto y Supabase. Si es posible, usá una instancia de pruebas. Suspendé temporalmente los pedidos beta durante la actualización de backend y frontend.
2. Extraé los archivos del ZIP dentro de AbrirYYa (la carpeta que contiene package.json). Aceptá reemplazar los archivos coincidentes. No incluye .git, .env.local, node_modules ni wrangler.jsonc.
3. Abrí Supabase → SQL Editor. Si **todavía no aplicaste** 019_COBERTURA_AMBA.sql, ejecutalo primero (requiere las migraciones previas de la beta). Si ya lo aplicaste, NO lo repitas porque reinicializa el mínimo. Ejecutá después **020_CONFIGURACION_ENVIOS.sql**. El importe anterior se preserva si ya existe. Aplicá las migraciones sólo una vez.
4. Redesplegá la Edge Function desde PowerShell, en la raíz del proyecto ya vinculado a Supabase:

   ```powershell
   supabase functions deploy cotizar-envio
   ```

   El código anterior de esa función usa la fórmula fija y deja de ser compatible con 020. Por eso hay que desplegar la función nueva inmediatamente tras migrar.
5. Probá localmente:

   ```powershell
   npm ci
   npm run dev
   npm run build
   ```

   La app exige Node compatible con la versión actual de Vite del proyecto; si ya funcionaba con tu instalación, mantenela.
6. Probá las funciones antes de reabrir la beta y de subir el código al repositorio:

   - Administrador: Administración → Gestión de envíos; verificá que no exista una entrada independiente de configuración.
   - Pedidos: comprobar búsqueda, estados, cancelación, reseña y detalle.
   - Configuración: comprobar tarifas, dirección, mapa, habilitación de métodos y mínimo de la promoción.
   - Cambiar el mínimo de $50.000 a $75.000 y guardar. Como cliente de Avellaneda/Lanús/CABA, antes de llegar a $75.000 el carrito debe mostrar el importe faltante. Al alcanzar el mínimo debe ser gratis.
   - Como cliente de Quilmes, incluso al alcanzar $75.000, verificar que el envío conserve la tarifa por distancia.
   - Verificar que el cliente no accede al formulario de configuración ni puede actualizar config_envios por API.
   - Intentar confirmar una cotización creada antes de un cambio de tarifas/mínimo: debe requerir recotizar.
   - Restaurar $50.000 después de las pruebas si ése es el mínimo deseado.
7. Subí los cambios (revisá primero los archivos con git status):

   ```powershell
   git add src supabase/functions/cotizar-envio supabase/migrations/019_COBERTURA_AMBA.sql supabase/migrations/020_CONFIGURACION_ENVIOS.sql docs/INSTRUCCIONES_COBERTURA_AMBA.md docs/INSTRUCCIONES_CONFIGURACION_ENVIOS.md tests/cobertura-amba.test.mjs tests/minimo-envio-gratis.test.mjs tests/costo-envio-amba.sql
   git commit -m "Integrar configuracion de envios y minimo promocional editable"
   git push origin main
   ```

   Verificá en Cloudflare el despliegue correcto del commit. Si no está conectado a GitHub, utilizá tu comando de despliegue habitual.

## Pruebas incluidas
Con Node 24:

```powershell
node --test tests/cobertura-amba.test.mjs tests/minimo-envio-gratis.test.mjs
```

En Supabase SQL Editor, después de aplicar 020, podés ejecutar **tests/costo-envio-amba.sql** para validar la fórmula y permisos sin crear pedidos ni modificar datos.

Las pruebas unitarias de clasificación y del importe pasaron con datos simulados. Se comprobó sintaxis de TypeScript de la Edge Function. No se pudo ejecutar el build React porque el entorno no dispone de las dependencias npm en caché, ni probar el PostgreSQL y los servicios de mapas de tu proyecto. Completá las pruebas locales antes de publicar.
