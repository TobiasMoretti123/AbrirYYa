import { emailValido } from './validaciones.js'

export const codigoValido = codigo => typeof codigo === 'string' && /^\d{6}$/.test(codigo)
export const normalizarCodigo = valor => valor.replace(/[^0-9]/g, '').slice(0, 6)

export function crearServicioCodigo(auth) {
  async function verificarCodigo(email, codigo, modo, captchaToken) {
    if (!emailValido(email) || !codigoValido(codigo) || !['confirmacion', 'recuperacion'].includes(modo))
      throw {code:'codigo_invalido'}
    const {data: estado, error: errorSesion} = await auth.getSession()
    if (errorSesion) throw errorSesion
    if (estado.session) throw {code:'sesion_activa'}
    const {data,error} = await auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: codigo,
      type: modo === 'recuperacion' ? 'recovery' : 'email',
      ...(captchaToken?{options:{captchaToken}}:{})
    })
    if (error) throw error
    if (!data?.session?.user?.id) throw {code:'codigo_invalido'}
    return data
  }

  async function reenviarConfirmacion(email,captchaToken) {
    if (!emailValido(email)) throw {code:'codigo_invalido'}
    // No crear cuentas ni revelar si el correo existe.
    await auth.resend({type:'signup', email:email.trim().toLowerCase(),...(captchaToken?{options:{captchaToken}}:{})})
  }

  return {verificarCodigo,reenviarConfirmacion}
}
export function mensajeErrorCodigo(error) {
  if (error?.code === 'sesion_activa') return 'Ya hay una sesión abierta. Cerrala antes de verificar otro correo.'
  if (Number(error?.status) === 429 || ['over_request_rate_limit','over_email_send_rate_limit'].includes(error?.code))
    return 'Hubo demasiados intentos. Esperá unos minutos y volvé a intentar.'
  if (['otp_expired','invalid_otp','codigo_invalido','invalid_credentials','validation_failed'].includes(error?.code))
    return 'El código es incorrecto, venció o ya fue utilizado. Revisalo o solicitá uno nuevo.'
  return 'No pudimos verificar el código. Revisá los datos o solicitá uno nuevo.'
}
