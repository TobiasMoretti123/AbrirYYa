import { emailValido } from './validaciones.js'
import { urlRecuperacion, validarPasswordNueva } from './passwords.js'

export function crearServicioPassword(auth, estadoRecuperacion, ubicacion) {
async function solicitarRecuperacion(email,captchaToken) {
  if (!emailValido(email)) throw new Error('Ingresá un correo válido.')
  // No revelar si el correo pertenece a una cuenta: la UI muestra siempre
  // el mismo mensaje, incluso si el proveedor rechaza el envío.
  await auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: urlRecuperacion(ubicacion()),
    ...(captchaToken?{captchaToken}:{})
  })
}

function validar(password, confirmar, actual) {
  const error = validarPasswordNueva(password, confirmar, actual)
  if (error) throw new Error(error)
}
async function comprobarUsuario(id) {
  const {data, error} = await auth.getUser()
  if (error) throw error
  if (!id || data.user?.id !== id) throw {code:'session_not_found'}
}

async function cambiarPassword(id, actual, password, confirmar) {
  if(typeof actual !== 'string' || !actual) throw new Error('Ingresá tu contraseña actual.')
  validar(password, confirmar, actual)
  await comprobarUsuario(id)
  // Supabase JS >= 2.102. Activar Require current password en el servidor.
  const {error} = await auth.updateUser({password, current_password: actual})
  if (error) throw error
}

async function restablecerPassword(id, password, confirmar) {
  validar(password, confirmar)
  // Sólo aceptar el usuario de un evento PASSWORD_RECOVERY real del SDK.
  if (!id || estadoRecuperacion().usuarioId !== id) throw {code:'session_not_found'}
  await comprobarUsuario(id)
  if (estadoRecuperacion().usuarioId !== id) throw {code:'session_not_found'}
  const {error} = await auth.updateUser({password})
  if (error) throw error
}

async function cerrarSesionPassword(scope = 'global') {
  const {error} = await auth.signOut({scope})
  if (error) {
    const {data, error: errorSesion} = await auth.getSession()
    if (errorSesion || data.session) throw error
  }
}

return {solicitarRecuperacion,cambiarPassword,restablecerPassword,cerrarSesionPassword}
}
