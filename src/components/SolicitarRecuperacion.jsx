import {useCaptcha} from './Captcha'
import IndicadorCarga from './IndicadorCarga'
import { useRef, useState } from 'react'
import { emailValido } from '../utils/validaciones'
import { solicitarRecuperacion } from '../services/passwordService'
import VerificarCodigo from './VerificarCodigo'

export default function SolicitarRecuperacion({emailInicial='',onVolver}) {
  const [email,E]=useState(emailInicial),[error,X]=useState(''),[enviado,S]=useState(false),[busy,B]=useState(false)
  const enviando=useRef(false)
  const captcha=useCaptcha()
  async function enviar(e) {
    e.preventDefault()
    if (enviando.current || enviado) return
    X('')
    if (!emailValido(email)) {X('Ingresá un correo electrónico válido.');return}
    if(!captcha.listo){X('Completá la verificación de seguridad.');return}
    enviando.current=true;B(true)
    try { await solicitarRecuperacion(email,captcha.token) } catch {
      // Misma respuesta para evitar revelar si una dirección tiene cuenta.
    } finally { S(true);B(false);enviando.current=false;captcha.reiniciar() }
  }
  if(enviado)return <VerificarCodigo modo="recuperacion" emailInicial={email} enviado onVolver={onVolver}/>
  return <div className="login-container"><form className="login-box password-auth" onSubmit={enviar}>
    <h1>¿Olvidaste tu contraseña?</h1>
    <p>Ingresá tu correo y te ayudamos a recuperar el acceso a tu cuenta.</p>
    <>
      <label htmlFor="recuperar-email">Correo electrónico</label>
      <input id="recuperar-email" type="email" autoComplete="email" maxLength={254} required disabled={busy} value={email} onChange={e=>{E(e.target.value);X('')}}/>
      {error&&<p className="error" role="alert">{error}</p>}
      {captcha.widget}
      <button type="submit" disabled={busy||!captcha.listo}>{busy?<IndicadorCarga compacto texto="Solicitando…"/>:'Enviar código de recuperación'}</button>
    </>
    <button type="button" disabled={busy} onClick={onVolver}>Volver a iniciar sesión</button>
  </form></div>
}
