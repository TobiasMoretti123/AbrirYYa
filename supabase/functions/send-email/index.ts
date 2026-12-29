
import { Webhook } from 'npm:standardwebhooks@1'

interface EmailHookPayload {
  user: {
    email: string
  }
  email_data: {
    token?: string
    email_action_type: string
  }
}

function respuesta(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json'
    }
  })
}

function errorRespuesta(message: string, status: number) {
  return respuesta({
    error: {
      http_code: status,
      message
    }
  }, status)
}

Deno.serve(async (req) => {

  // Solo se permiten solicitudes POST.
  if (req.method !== 'POST') {
    return errorRespuesta('Método no permitido.', 405)
  }

  // Obtener los secretos de Supabase.
  const apiKey = Deno.env.get('BREVO_API_KEY')
  const hookSecret = Deno.env.get('SEND_EMAIL_HOOK_SECRET')
  const senderEmail = Deno.env.get('BREVO_SENDER_EMAIL')

  if (!apiKey || !hookSecret || !senderEmail) {
    return errorRespuesta(
      'Servicio de correo no configurado.',
      503
    )
  }

  // Verificar la firma de Supabase.
  let payload: EmailHookPayload

  try {
    const webhook = new Webhook(
      hookSecret.replace(/^v1,whsec_/, '')
    )

    payload = webhook.verify(
      await req.text(),
      Object.fromEntries(req.headers)
    ) as EmailHookPayload

  } catch {
    return errorRespuesta('Solicitud no autorizada.', 401)
  }

  try {

    const email = payload.user?.email
    const emailData = payload.email_data

    // Validar los datos recibidos.
    if (typeof email !== 'string' || !email || !emailData) {
      return errorRespuesta('Datos inválidos.', 400)
    }

    // Identificar si corresponde a una notificación
    // de cambio de contraseña.
    const esNotificacion =
      emailData.email_action_type ===
      'password_changed_notification'

    // Validar el código OTP únicamente en los correos
    // que requieren un código de verificación.
    if (
      !esNotificacion &&
      (
        typeof emailData.token !== 'string' ||
        !/^\d{6}$/.test(emailData.token)
      )
    ) {
      return errorRespuesta('Código inválido.', 400)
    }

    // Seleccionar la plantilla correspondiente.
    let templateId: number

    switch (emailData.email_action_type) {

      // Confirmación de cuenta.
      case 'signup':
        templateId = Number(
          Deno.env.get('BREVO_SIGNUP_TEMPLATE_ID')
        )
        break

      // Recuperación de contraseña.
      case 'recovery':
        templateId = Number(
          Deno.env.get('BREVO_RECOVERY_TEMPLATE_ID')
        )
        break

      // Aviso de contraseña modificada.
      case 'password_changed_notification':
        templateId = Number(
          Deno.env.get('BREVO_PASSWORD_CHANGED_TEMPLATE_ID')
        )
        break

      // Otros tipos de correo.
      default:
        return errorRespuesta(
          'Tipo de correo todavía no configurado.',
          400
        )
    }

    // Validar el ID de la plantilla.
    if (
      !Number.isSafeInteger(templateId) ||
      templateId <= 0
    ) {
      return errorRespuesta(
        'Plantilla no configurada.',
        503
      )
    }

    // Enviar el correo mediante la API de Brevo.
    const resultado = await fetch(
      'https://api.brevo.com/v3/smtp/email',
      {
        method: 'POST',

        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },

        body: JSON.stringify({

          sender: {
            name: 'Abrir Y Ya',
            email: senderEmail
          },

          to: [
            {
              email: email
            }
          ],

          templateId: templateId,

          // Solo enviar el código cuando corresponda.
          ...(!esNotificacion
          ? { params: { code: emailData.token } }
          : {})
        }),

        signal: AbortSignal.timeout(3500)
      }
    )

    // Controlar errores de Brevo.
    if (!resultado.ok) {

      console.error(
        'Error de Brevo:',
        resultado.status
      )

      return errorRespuesta(
        'No se pudo enviar el correo electrónico.',
        502
      )
    }

    // Registrar el envío sin exponer datos sensibles.
    console.log(
      'Correo enviado correctamente:',
      emailData.email_action_type
    )

    return respuesta({})

  } catch {

    console.error('Error en el servicio de correo.')

    return errorRespuesta(
      'Ocurrió un error al enviar el correo.',
      500
    )
  }
})
