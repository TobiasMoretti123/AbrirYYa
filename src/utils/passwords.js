import { passwordValida } from './validaciones.js'

export const MENSAJE_RECUPERACION = 'Si el correo está registrado y el servicio de correo está disponible, vas a recibir un enlace para elegir una nueva contraseña. Revisá también spam.'
export const MENSAJE_PASSWORD_CAMBIADA = '¡Contraseña actualizada! Iniciá sesión con tu nueva contraseña.'

export function esRetornoRecuperacion(url) {
  const u = new URL(url)
  return u.searchParams.get('recuperar') === '1' ||
    new URLSearchParams(u.hash.slice(1)).get('type') === 'recovery'
}
export function urlRecuperacion(url) {
  // Sólo la ubicación de la aplicación, nunca una URL elegida por el usuario.
  const u = new URL(url)
  u.search = '?recuperar=1'
  u.hash = ''
  return u.toString()
}
export function validarPasswordNueva(password, confirmar, actual) {
  if (typeof password !== 'string' || !passwordValida(password))
    return 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un símbolo.'
  if (new TextEncoder().encode(password).length > 72)
    return 'La contraseña es demasiado larga. Usá hasta 72 bytes.'
  if (password !== confirmar) return 'Las contraseñas no coinciden.'
  if (actual !== undefined && !actual) return 'Ingresá tu contraseña actual.'
  if (actual !== undefined && password === actual) return 'La nueva contraseña debe ser diferente de la actual.'
  return ''
}
export function mensajeErrorPassword(err) {
  switch (err?.code) {
    case 'invalid_credentials':
    case 'invalid_current_password':
    case 'current_password_invalid':
      return 'La contraseña actual no es correcta.'
    case 'same_password':
      return 'La nueva contraseña debe ser diferente de la anterior.'
    case 'weak_password':
      return 'Elegí una contraseña más segura y evitá contraseñas conocidas o filtradas.'
    case 'reauthentication_needed':
    case 'reauthentication_not_valid':
      return 'Por seguridad, volvé a iniciar sesión antes de cambiar la contraseña. Si no la recordás, usá la recuperación por correo.'
    case 'session_not_found':
    case 'session_expired':
    case 'jwt_expired':
    case 'otp_expired':
      return 'Tu sesión o enlace venció. Iniciá sesión o solicitá otro enlace.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Hubo demasiados intentos. Esperá unos minutos y volvé a intentar.'
    default:
      return Number(err?.status)===429 ? 'Hubo demasiados intentos. Esperá unos minutos y volvé a intentar.' : 'No pudimos actualizar la contraseña. Revisá tu conexión y volvé a intentar.'
  }
}
