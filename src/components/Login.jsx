import {useCaptcha} from './Captcha'
import VerificarCodigo from './VerificarCodigo'
import IndicadorCarga from './IndicadorCarga'
import { mensajeError } from '../utils/mensajesError'
import { useRef, useState } from 'react'
import PasswordField from './PasswordField'
import SolicitarRecuperacion from './SolicitarRecuperacion'
import { emailValido } from '../utils/validaciones'
function Login({ onLogin, onRegister, mensaje, onVolver }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [recuperar, setRecuperar] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const captcha=useCaptcha()
  const enviando=useRef(false)
  async function handleSubmit(e) {
    e.preventDefault()
    if(enviando.current)return
    setError('')
    if (!emailValido(email)) { setError('Ingresá un email válido.'); return }
    if (!password) { setError('Ingresá tu contraseña.'); return }
    if (!captcha.listo) {setError('Completá la verificación de seguridad.');return}
    enviando.current=true;setCargando(true)
    try { await onLogin(email.trim().toLowerCase(), password, captcha.token) }
    catch (err) { setError(mensajeError(err, 'login')) }
    finally { enviando.current=false;setCargando(false);captcha.reiniciar() }
  }
  if(confirmar) return <VerificarCodigo emailInicial={email} onVolver={()=>setConfirmar(false)}/>
  if(recuperar) return <SolicitarRecuperacion emailInicial={email} onVolver={()=>setRecuperar(false)}/>
  return <div className="login-container"><form className="login-box" onSubmit={handleSubmit}>
    <h1>Iniciar sesión</h1><p>Ingresá tus credenciales</p>
    {mensaje&&<div className="password-info" role="status">{mensaje}</div>}
    <label htmlFor="login-email">Email</label><input id="login-email" type="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
    <label htmlFor="login-password">Contraseña</label><PasswordField id="login-password" value={password} onChange={setPassword} required={false} autoComplete="current-password" disabled={cargando} />
    <button type="button" className="password-olvido" disabled={cargando} onClick={()=>{setPassword('');setError('');captcha.reiniciar();setRecuperar(true)}}>Olvidé mi contraseña</button>
    {error && <p className="error" role="alert">{error}</p>}
    {captcha.widget}
    <button type="submit" disabled={cargando||!captcha.listo}>{cargando ? <IndicadorCarga compacto texto="Ingresando…" /> : 'Ingresar'}</button>
    <button type="button" className="password-olvido" disabled={cargando} onClick={()=>{setPassword('');setError('');captcha.reiniciar();setConfirmar(true)}}>Confirmar mi correo</button>
    {onRegister ? <button type="button" onClick={onRegister} disabled={cargando}>Crear una cuenta</button> : <p>El registro no está disponible en este momento.</p>}
    {onVolver && <button className="password-olvido" type="button" disabled={cargando} onClick={onVolver}>Volver al inicio</button>}
  </form></div>
}
export default Login
