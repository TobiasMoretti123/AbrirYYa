// Mensajes públicos: no mostrar detalles técnicos, consultas SQL ni información interna.
const CODIGOS = {
  invalid_credentials: 'El correo o la contraseña no son correctos. Revisalos e intentá nuevamente.',
  email_not_confirmed: 'Todavía falta confirmar tu correo. Revisá tu bandeja de entrada y la carpeta de spam.',
  email_exists: 'No pudimos completar el registro con ese correo. Si ya tenés una cuenta, iniciá sesión o recuperá tu contraseña.',
  user_already_exists: 'No pudimos completar el registro con ese correo. Si ya tenés una cuenta, iniciá sesión o recuperá tu contraseña.',
  email_address_invalid: 'Revisá el correo electrónico e intentá nuevamente.',
  weak_password: 'Elegí una contraseña más segura: al menos 8 caracteres, mayúscula, minúscula, número y símbolo.',
  over_email_send_rate_limit: 'Se enviaron demasiados correos. Esperá unos minutos antes de volver a intentar.',
  over_request_rate_limit: 'Hubo demasiados intentos. Esperá unos minutos e intentá de nuevo.',
  captcha_failed: 'No pudimos completar la verificación de seguridad. Volvé a intentarlo.',
  signup_disabled: 'El registro no está disponible en este momento. Intentá más tarde.',
  email_provider_disabled: 'El acceso por correo no está disponible en este momento.',
  validation_failed: 'Revisá los datos ingresados e intentá nuevamente.',
  unexpected_failure: 'Ocurrió un problema inesperado. Intentá nuevamente en unos minutos.',
  request_timeout: 'La operación tardó demasiado. Comprobá tu conexión e intentá de nuevo.',
  user_not_found: 'No encontramos ese usuario. Actualizá la lista e intentá nuevamente.',
  same_password: 'La nueva contraseña debe ser diferente de la anterior.',
}

export function mensajeError(error, contexto = 'general') {
  const codigo = String(error?.code ?? '').toLowerCase()
  const status = Number(error?.status ?? 0)
  const original = String(error?.message ?? error ?? '').trim()
  const texto = original.toLowerCase()

  if (contexto === 'productos' && codigo === '23505') return 'Ya existe esa combinación en el catálogo.'
  if (contexto === 'productos' && codigo === '23503') return 'Este registro está relacionado con otros productos. Eliminá primero esas relaciones o desactivalo.'
  if (contexto === 'productos' && codigo === '23514') return 'Revisá la presentación y el precio ingresados.'
  if (CODIGOS[codigo]) return CODIGOS[codigo]
  if (/(invalid login credentials|invalid credentials|email or password is incorrect)/i.test(texto)) return CODIGOS.invalid_credentials
  if (/(email not confirmed|email_not_confirmed)/i.test(texto)) return CODIGOS.email_not_confirmed
  if (/(already registered|already exists|duplicate key|unique constraint|email_exists|user_already_exists)/i.test(texto)) return CODIGOS.email_exists
  if (/(password should|password is too weak|weak_password)/i.test(texto)) return CODIGOS.weak_password
  if (/(rate limit|too many requests|too many attempts)/i.test(texto) || status === 429) return CODIGOS.over_request_rate_limit
  if (/(failed to fetch|networkerror|network request failed|fetch failed|load failed|cors|connection refused)/i.test(texto)) return 'No pudimos conectarnos. Revisá tu conexión a internet e intentá nuevamente.'
  if (/(jwt expired|invalid jwt|session expired|sesión expiró|sesión inválida|iniciá sesión nuevamente)/i.test(texto) || status === 401) return 'Tu sesión venció. Cerrá sesión y volvé a ingresar.'
  if (/(permission denied|not authorized|unauthorized|forbidden|row.level security|solo un administrador)/i.test(texto) || status === 403) return 'No tenés permisos para realizar esta acción.'
  if (/(no rows|pgrst116|not found)/i.test(texto) || status === 404) return 'No encontramos la información solicitada. Actualizá la página e intentá de nuevo.'
  if (status >= 500) return 'El servicio no está disponible por el momento. Intentá más tarde.'

  // Los errores de validación propios de la aplicación ya están escritos en español.
  const mensajesLocales = [
    /^ingresá /i, /^completá /i, /^la contraseña /i, /^las contraseñas /i,
    /^el cliente /i, /^nombre y apellido /i, /^no podés /i,
    /^revisá los datos del domicilio/i, /^debe existir /i, /^el correo /i, /^tu sesión /i, /^ya existe /i, /^no encontramos /i,
  ]
  if (mensajesLocales.some(exp => exp.test(original))) return original

  const porContexto = {
    login: 'No pudimos iniciar sesión. Revisá tus datos e intentá nuevamente.',
    registro: 'No pudimos completar el registro. Revisá los datos e intentá nuevamente.',
    productos: 'No pudimos completar la operación del catálogo. Intentá nuevamente.',
    usuarios: 'No pudimos realizar la operación. Intentá nuevamente.',
    perfil: 'No pudimos cargar tu perfil. Intentá cerrar sesión y volver a ingresar.',
    sesion: 'No pudimos comprobar tu sesión. Recargá la página e intentá nuevamente.',
    general: 'Ocurrió un inconveniente. Intentá nuevamente.',
  }
  return porContexto[contexto] ?? porContexto.general
}
