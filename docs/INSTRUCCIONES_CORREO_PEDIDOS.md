# Confirmación de compra — plantilla Brevo #4

Complemento para el proyecto revisado AbrirYYa(6).zip y el parche OTP. No reemplaza send-email, no toca el frontend ni las tres plantillas de autenticación. El pedido se registra con crear_pedido como antes. La migración 025 crea una cola privada y un trigger; los pedidos históricos no se encolan. El trabajador lee exclusivamente pedidos y detalles persistidos, sin confiar en datos del cliente.

## Configuración paso a paso
1. Copiar este ZIP en la raíz del proyecto, conservando las carpetas. Confirmar que la plantilla #4 existe, está activa y el dominio/remitente están autenticados. La plantilla usa params.customer_name, params.order_number, params.items (item.name, item.quantity, item.description, item.total), params.subtotal, params.shipping, params.total_label, params.total, params.delivery_message. El enlace estático puede ser https://abriryya.com. No declara un pago aprobado ni un envío gratuito si está pendiente de coordinar.
2. En Supabase > Edge Functions > Secrets crear BREVO_ORDER_TEMPLATE_ID con valor 4 (o el ID real). Mantener BREVO_API_KEY y BREVO_SENDER_EMAIL existentes.
3. Generar un secreto exclusivo para el trabajador en PowerShell. No compartirlo ni llevarlo a React/Git.
   ```powershell
   $bytes = New-Object byte[] 32
   $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
   $rng.GetBytes($bytes)
   $rng.Dispose()
   [Convert]::ToBase64String($bytes) | Set-Clipboard
   ```
   Pegar el valor en Edge Functions > Secrets como ORDER_EMAIL_WEBHOOK_SECRET. En Vault (interfaz del dashboard, Database o Integrations), guardar el MISMO valor como order_email_webhook_secret. Guardar también order_email_project_url con la URL base del proyecto https://<project-ref>.supabase.co (sin /functions/v1, sin barra final). No guardar la clave de Brevo en Vault ni utilizar la service role como credencial de cron. Limpiar el portapapeles después.
4. Revisar y aplicar únicamente supabase/migrations/025_CORREOS_PEDIDOS.sql mediante SQL Editor, en el proyecto correcto y después de confirmar migraciones 001–024. Preferir pruebas en proyecto de staging; si localhost comparte Supabase con producción, la migración y el cron afectan a ambos. La cola empezará a guardar los nuevos pedidos al aplicar el SQL, pero no enviará hasta activar el cron. No volver a ejecutar las migraciones existentes.
5. Desplegar desde la raíz:
   ```powershell
   supabase functions deploy send-order-email --no-verify-jwt
   ```
   Solo la nueva función prescinde del JWT: compara un secreto aleatorio propio en cada petición. Si se usa el archivo config.toml para despliegues, agregar (sin reemplazar las otras secciones):
   ```toml
   [functions.send-order-email]
   verify_jwt = false
   ```
6. En Supabase habilitar pg_cron y pg_net (Database > Extensions, o Integrations > Cron si corresponde). SQL Editor: ejecutar supabase/setup/ACTIVAR_CORREOS_PEDIDOS.sql. No contiene valores secretos; los obtiene de Vault. Esto activa una tarea cada minuto que solo llama a la función si hay pedidos pendientes o reservas vencidas.
7. Comprar con un cliente de prueba desde localhost y revisar el correo en Brevo. Debería llegar normalmente dentro de aproximadamente un minuto si la cola y Brevo están disponibles. Comprobar también retiro, envío gratuito y pendiente de coordinar, y que no se reenvíe un pedido por recargar la página. No probar con direcciones de terceros sin su consentimiento.
8. Diagnóstico desde SQL Editor:
   ```sql
   select p.numero_pedido,q.estado,q.intentos,q.ultimo_error,q.enviado_en
   from public.pedido_email_outbox q
   join public.pedidos p on p.id=q.pedido_id
   order by q.creado_en desc limit 20;
   ```
   Estados: pendiente (esperando), enviando (reservado), enviado (aceptado por Brevo, no garantiza entrega), revision (comprobar logs de Brevo), omitido (cancelado antes del envío). Se reintenta solo HTTP 429 hasta tres intentos, con pausa de cinco minutos; respuestas ambiguas, errores de configuración o reservas vencidas quedan en revisión para no duplicar envíos. Revisar periódicamente el estado revision. No reencolar manualmente sin confirmar en logs que el correo no fue aceptado. Dedupe adicional mediante idempotencyKey de Brevo (TTL limitada, no garantía absoluta).
9. Pausa: ejecutar `select cron.unschedule('abriryya-correos-pedidos');`. No elimina pedidos ni notificaciones pendientes. Si la configuración de Brevo es inestable, no activar la tarea hasta verificarlo. Para revertir también la cola, desactivar el trigger (no borrar históricos) mediante `alter table public.pedidos disable trigger encolar_correo_pedido;`; reactivarlo con ENABLE TRIGGER cuando corresponda.

## Pruebas y limitaciones
11 pruebas Node ejecutadas: formateo de importes, entregas, datos inconsistentes, protección básica de texto, autorizaciones, idempotencia y respuestas simuladas. No se ejecutó la migración en PostgreSQL/Supabase ni se enviaron correos reales desde este entorno. No hay garantía de entrega instantánea; validar el SQL y el trabajador en un entorno de prueba antes de producción. Se usa el cron de un minuto en vez de enviar dentro de la compra para que Brevo no bloquee el pedido; no es una confirmación de pago.
