# Abrir Y Ya 1.0.0 – Publicación y futuras actualizaciones

## 1. Preparar la versión
Este parche corresponde a AbrirYYa(7).zip. Descomprimir **sobre la raíz** de tu proyecto, conservando tus archivos, datos y .env.local. No reemplaza la base de datos, las imágenes, las migraciones ni las Edge Functions existentes. No incluye claves reales. Guardá una copia o commit antes de aplicar.

Usá Node.js 24 LTS. Desde PowerShell, en la raíz del proyecto:
```powershell
npm ci
npm test
npm run dev
```
En tu .env.local, conservá VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY (o las variables públicas que ya usabas); agregar/actualizar:
```dotenv
VITE_REGISTRO_PUBLICO=true
```
La variable no activa el registro en Supabase: solo controla la interfaz. Si se omite, la interfaz lo permite por defecto. VITE_ son variables públicas incorporadas al JavaScript de producción; nunca colocar service_role, claves secretas, claves Brevo ni secreto de Turnstile allí.
Reiniciar Vite al modificar el .env.local. Comparar el project-ref de VITE_SUPABASE_URL con el del dashboard y con el de las solicitudes /auth/v1 en DevTools de la web oficial. Si coinciden, localhost y producción usan la misma base. Para pruebas con cambios del backend se recomienda un proyecto de staging independiente. No usar clientes reales para pruebas.

## 2. Habilitar el registro en Supabase
En el proyecto correspondiente, Authentication > Sign In / Providers (el nombre puede variar según la versión del dashboard):
- Allow new users to sign up: ON.
- Email: habilitado.
- Confirm email: ON (obligatorio; no permitir iniciar sesión sin confirmar).
- Allow anonymous sign-ins: OFF.
- Proveedores no utilizados: OFF.
- Contraseña mínima 8 caracteres y complejidad acorde a la aplicación, cuando esas opciones estén disponibles. Require current password para cambios de contraseña en sesión, si está disponible; probar recuperación y cambio por separado.
- Email OTP length: 6, exactamente; expiración recomendada 600 segundos si se puede configurar. No aumentar límites indiscriminadamente.

Authentication > URL Configuration:
- Site URL: https://abriryya.com
- Redirect URLs: https://abriryya.com/ y https://abriryya.com/?recuperar=1
- Solo para pruebas locales en staging o temporalmente: http://localhost:5173/ y http://localhost:5173/?recuperar=1. Quitarlas del proyecto productivo después de las pruebas si no son necesarias.
- Evitar comodines amplios y quitar orígenes antiguos que ya no se utilicen cuando se confirme que no hay flujos pendientes que los necesiten.

Authentication > Hooks: conservar Send Email Hook HTTPS y secreto actuales; no cambiar SMTP/DNS si funciona. Confirmar que la longitud OTP es seis. El hook maneja signup, recovery y password_changed_notification. En Authentication > Emails > Security mantener Password changed activado. No activar nuevos tipos de correo que la función no procesa.

## 3. Protección antiabuso antes de abrir el registro a clientes reales
Preparé integración opcional con Cloudflare Turnstile. En Cloudflare > Turnstile crear widget administrado para abriryya.com y, en staging, un widget/clave de prueba compatible con localhost. Copiar SOLO la Site Key al frontend:
```dotenv
VITE_TURNSTILE_SITE_KEY=TU_SITE_KEY_PUBLICA
```
En Supabase > Authentication > Attack Protection, seleccionar Cloudflare Turnstile y guardar el Secret Key únicamente en el backend. No habilitar la verificación en producción antes de desplegar un frontend que incluya el widget, porque el frontend anterior no podría autenticarse. Coordinar el cambio, probar primero en staging y validar registro, ingreso, reenvío y recuperación. Verificar los límites en Authentication > Rate Limits y las cuotas reales de Brevo/Supabase.
Guía oficial: https://supabase.com/docs/guides/auth/auth-captcha
Importante: el widget en React no protege por sí solo. La comprobación real tiene que estar activada en Supabase.

## 4. Correo y pedidos
No se modifica send-email ni send-order-email de la versión entregada. Confirmar en Brevo que el dominio abriryya.com sigue autenticado, sender marketing@abriryya.com verificado, y plantillas activas:
- #1 registro, #2 recuperación (params.code, 6 dígitos)
- #3 contraseña modificada (sin OTP)
- #4 confirmación de compra (ver docs/INSTRUCCIONES_CORREO_PEDIDOS.md)
Comprobar que los IDs reales coinciden con los secretos del backend. Para el correo #4 verificar migración 025, cola, cron y secretos siguiendo esa guía; aplicar la migración y activar cron solamente si aún no se hicieron, no copiar antiguos scripts a ciegas. El correo confirma un pedido, no un pago. No importa si el usuario está en localhost o en el dominio: con el mismo proyecto Supabase comparte los mismos correos/pedidos.

## 5. Verificar antes de publicar
- En incógnito, comprobar portada pública, Sobre nosotras, móvil, Crear cuenta e ingreso.
- Crear un cliente de prueba con una dirección de correo controlada. Revisar OTP, código incorrecto, expiración, reenvío y no acceso sin verificación.
- Comprobar recuperación y cambio de contraseña, incluyendo correos.
- Confirmar que no es posible crear un administrador mediante el registro público. Revisar RLS y permisos con un usuario anónimo, un cliente y un administrador. Ningún cliente debe leer pedidos o perfiles ajenos o modificar precios vía API.
- Comprar un pedido ficticio, comprobar variantes, ofertas, total, entrega/retiro, coordinación, envío gratuito donde corresponda, y correo #4. Verificar que no se duplique al reintentar. Revisar cola y logs en Supabase/Brevo sin revelar datos personales.
- Verificar desde un celular y desde PC. Comprobar datos de contacto y disponibilidad de productos.
- Antes de ventas reales: completar las políticas de privacidad, condiciones de venta, identidad y contacto del responsable comercial, medios de pago, entrega, cancelaciones/reclamos y requisitos alimentarios aplicables. El aviso breve de datos en registro no reemplaza una política de privacidad. No inventar datos ni condiciones. Verificar obligaciones con asesoramiento local (AAIP: https://www.argentina.gob.ar/aaip/datospersonales).
- Configurar copias de seguridad y monitoreo conforme al plan de Supabase. Limitar permisos y usar MFA para cuentas administrativas y paneles.

## 6. Publicar en el Worker existente
Desde la raíz y sin cambiar el dominio ni rehacer DNS:
```powershell
npm run build
npm run preview
```
Validar el build en la URL que indique Vite; cerrar con Ctrl+C. Revisar el proyecto de Supabase al que apunta. Luego:
```powershell
npx wrangler whoami
npm run deploy
```
El script ejecuta build y wrangler deploy. wrangler.jsonc conserva el nombre existente abriryya. Verificar que es la cuenta correcta. Si ya tenés Cloudflare Builds conectado a GitHub y despliega main automáticamente, usar ese mecanismo en lugar de duplicar un deploy manual. Configurar las VITE_ públicas como variables del entorno de compilación en Cloudflare Builds si lo usás.
Probar https://abriryya.com en incógnito después del despliegue. Verificar dominio, HTTPS y que no quede en caché la portada anterior. El dominio personalizado se mantiene configurado en Cloudflare.

## 7. Cómo actualizar a partir de ahora
1. Abrir una rama para cambios si son grandes, probar sin clientes reales y conservar la versión desplegada.
2. Cambiar código, correr npm ci si cambió el lockfile, npm test, npm run build y npm run dev/preview para comprobar visualmente.
3. Revisar diff y archivos que vas a guardar. No subir .env.local, node_modules, dist, ZIPs ni claves.
```powershell
git status
git diff
git add -A
git diff --cached --stat
git commit -m "Descripcion de la mejora"
git push
```
4. Si se publican manualmente los cambios ya aprobados, ejecutar npm run deploy. Si main se despliega automáticamente, verificar el build en Cloudflare. No usar push --force.
5. Comprobar la web oficial y las funcionalidades afectadas después de cada versión.

Cambios de base de datos: crear una migración nueva (a partir de 026), no editar una ya aplicada. Hacer backup, probar en staging, aplicar solo las pendientes antes de desplegar el frontend que las necesita. Para cambiar solo una Edge Function, desplegar solo esa función en el proyecto correcto. El hook firmado y el trabajador protegido por secreto conservan verify_jwt=false:
```powershell
supabase functions deploy send-email --no-verify-jwt
supabase functions deploy send-order-email --no-verify-jwt
```
Ejecutar únicamente el comando de la función modificada. Otras funciones conservan sus controles de autenticación; no desactivar JWT globalmente. No sobrescribir secretos ni cambiar el hook si no cambió su configuración.

Si falla el frontend: en Cloudflare Workers > Deployments, volver a una versión anterior compatible; también consultar wrangler rollback. Esto no revierte migraciones, pedidos, parámetros de Supabase ni secretos. Evitar revertir a una versión anterior al CAPTCHA si el backend lo exige. Ante abuso del registro, deshabilitar Allow new users to sign up en Supabase (bloqueo real); opcionalmente compilar con VITE_REGISTRO_PUBLICO=false para ocultar el formulario.
Documentación: https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/

## Verificación técnica de este parche
123 pruebas Node exitosas. No se modifican las políticas RLS ni las migraciones SQL; son las de tu versión actual. No se ejecutó un build Vite completo en el entorno de revisión por falta de dependencias Linux instalables. No se probó contra Supabase/Brevo/Cloudflare en vivo, ni se comprobó la interfaz renderizada en el navegador. La validación y la publicación desde tu PC son imprescindibles.
