import { mensajeError } from '../utils/mensajesError'
import { useState } from 'react'
import PasswordField from './PasswordField'
import { emailValido } from '../utils/validaciones'
function Login({ onLogin, onRegister }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!emailValido(email)) { setError('Ingresá un email válido.'); return }
    if (!password) { setError('Ingresá tu contraseña.'); return }
    setCargando(true)
    try { await onLogin(email.trim().toLowerCase(), password) }
    catch (err) { setError(mensajeError(err, 'login')) }
    finally { setCargando(false) }
  }
  return <div className="login-container"><form className="login-box" onSubmit={handleSubmit}>
    <h1>Iniciar sesión</h1><p>Ingresá tus credenciales</p>
    <label htmlFor="login-email">Email</label><input id="login-email" type="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
    <label htmlFor="login-password">Contraseña</label><PasswordField id="login-password" value={password} onChange={setPassword} required={false} autoComplete="current-password" />
    {error && <p className="error" role="alert">{error}</p>}
    <button type="submit" disabled={cargando}>{cargando ? 'Ingresando...' : 'Ingresar'}</button>
    {onRegister ? <button type="button" onClick={onRegister} disabled={cargando}>Crear una cuenta</button> : <p>Beta privada · Solicitá tu cuenta al administrador.</p>}
  </form></div>
}
export default Login
