# Brevo: códigos de verificación de seis dígitos

Parche basado en AbrirYYa(6).zip. Copiar el contenido del ZIP sobre la raíz del mismo proyecto; no es un proyecto independiente. No contiene claves, archivos .env ni migraciones nuevas. Mantiene la beta privada y las validaciones existentes.

## Plantillas Brevo
- #1 Confirmación: variable `{{ params.code }}`, botón estático `https://abriryya.com`.
- #2 Recuperación: variable `{{ params.code }}`, botón estático `https://abriryya.com/?recuperar=1`.
- Remitente: marketing@abriryya.com, nombre Abrir Y Ya.
- Comprobar los IDs reales, activar las plantillas (si siguen inactivas) y verificar el dominio y remitente antes de las pruebas. No modificar DNS mientras los registros públicos sean correctos.

## Instalación y puesta en marcha (en etapas)
1. Copiar archivos. Ejecutar `node --test tests/*.test.mjs` con Node moderno (v24 comprobado), `npm ci` y `npm run build`. Si el build falla, no desplegar.
2. Desplegar primero el frontend mediante el flujo habitual de Cloudflare. Mantener el hook desactivado durante la preparación. Los enlaces de recuperación previos siguen siendo reconocidos, pero el formulario ya indica código.
3. En Supabase (proyecto correcto) comprobar Site URL https://abriryya.com, redirect URLs https://abriryya.com/ y https://abriryya.com/?recuperar=1. Confirm email debe estar activado. OTP length: 6. Mantener límites de envío/verificación del servidor; recomendamos expiración de 600 segundos si encaja con los requisitos del proyecto. Los códigos los genera y valida Auth: no hay código generado en el navegador ni almacenado por la Edge Function.
4. En Edge Functions > Secrets, confirmar BREVO_API_KEY, BREVO_SIGNUP_TEMPLATE_ID=1, BREVO_RECOVERY_TEMPLATE_ID=2 y BREVO_SENDER_EMAIL=marketing@abriryya.com. Añadir SEND_EMAIL_HOOK_SECRET con el secreto HTTP generado en Authentication > Hooks > Send Email. Debe ser el mismo en ambos lugares. Nunca pegar secretos en React, Git, capturas ni en el chat.
5. Desplegar la función desde la raíz: `supabase functions deploy send-email --no-verify-jwt`. El endpoint debe permanecer accesible a Supabase Auth; la firma Standard Webhooks es obligatoria y la función rechaza peticiones sin firma válida.
6. **Antes de activar el hook**, revisar en Authentication las plantillas/notificaciones y los flujos habilitados. El hook reemplaza todo el envío de Auth, incluido el SMTP anterior. Esta versión implementa solo signup y recovery; no activar si se utilizan invitaciones por email, magic links, cambio de correo con confirmación, reautenticación por correo o notificaciones de seguridad que requieran correo. Si alguno está habilitado, ampliar la función para cubrirlo antes de activar; no desactivar alertas necesarias para evitar adaptar el código. La gestión de administradores existente crea cuentas confirmadas y no usa inviteUserByEmail. No eliminar la configuración SMTP previa.
7. Vincular el hook HTTP al endpoint https://<PROJECT_REF>.supabase.co/functions/v1/send-email con el mismo secreto. Activar en una ventana de pruebas solo después de los pasos anteriores y con el dominio/remitente verificados.
8. Probar recuperación desde la app y desde el botón del correo en una ventana privada. Verificar código erróneo, vencido y reutilizado; código válido; contraseña nueva; cierre de sesión, contraseña anterior rechazada. Probar registro en un entorno de pruebas con registro permitido, reenvío, código válido y perfil asignado. No habilitar el registro público de producción solo para probar. Revisar logs transaccionales sin publicar secretos ni códigos. Si falla, desactivar el hook y volver temporalmente a las plantillas/enlaces y SMTP anteriores; restaurar frontend anterior si hace falta.

La verificación de confirmación usa verifyOtp(type: email), de acuerdo con la referencia JS; la recuperación usa type: recovery y requiere evento PASSWORD_RECOVERY antes de permitir nueva contraseña. Un enlace estático no concede permisos. Una sesión existente debe cerrarse antes de verificar un código para otra cuenta. El reenvío muestra mensajes neutros y espera local de 60 s; los límites efectivos los impone Supabase.

## Verificación local
108/108 pruebas de Node correctas, incluidas 11 nuevas pruebas de servicios OTP y hook simulado. No se verificó la firma criptográfica contra la librería real, ya que el test simula Webhook.verify. No se ejecutó el build de Vite ni pruebas reales contra Supabase/Brevo por falta de dependencias y acceso a los servicios. Es necesario realizar los pasos anteriores.
