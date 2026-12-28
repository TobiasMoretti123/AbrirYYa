import IndicadorCarga from './IndicadorCarga'
import { useRef, useState } from 'react'
import { emailValido } from '../utils/validaciones'
import { solicitarRecuperacion } from '../services/passwordService'
import { MENSAJE_RECUPERACION } from '../utils/passwords'

export default function SolicitarRecuperacion({emailInicial='',onVolver}) {
  const [email,E]=useState(emailInicial),[error,X]=useState(''),[enviado,S]=useState(false),[busy,B]=useState(false)
  const enviando=useRef(false)
  async function enviar(e) {
    e.preventDefault()
    if (enviando.current || enviado) return
    X('')
    if (!emailValido(email)) {X('Ingresá un correo electrónico válido.');return}
    enviando.current=true;B(true)
    try { await solicitarRecuperacion(email) } catch {
      // Misma respuesta para evitar revelar si una dirección tiene cuenta.
    } finally { S(true);B(false);enviando.current=false }
  }
  return <div className="login-container"><form className="login-box password-auth" onSubmit={enviar}>
    <h1>¿Olvidaste tu contraseña?</h1>
    <p>Ingresá tu correo y te ayudamos a recuperar el acceso a tu cuenta.</p>
    {!enviado ? <>
      <label htmlFor="recuperar-email">Correo electrónico</label>
      <input id="recuperar-email" type="email" autoComplete="email" maxLength={254} required disabled={busy} value={email} onChange={e=>{E(e.target.value);X('')}}/>
      {error&&<p className="error" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy?<IndicadorCarga compacto texto="Solicitando…"/>:'Enviar enlace de recuperación'}</button>
    </> : <div className="password-info" role="status">
      <strong>Revisá tu correo</strong><p>{MENSAJE_RECUPERACION}</p>
      <small>Si no llega, esperá unos minutos antes de volver a solicitarlo o contactá al administrador.</small>
    </div>}
    <button type="button" disabled={busy} onClick={onVolver}>Volver a iniciar sesión</button>
  </form></div>
}
