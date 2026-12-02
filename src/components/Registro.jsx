import { mensajeError } from '../utils/mensajesError'
import { useState } from 'react'
import PasswordField from './PasswordField'
import PasswordRequirements from './PasswordRequirements'
import TelefonoField from './TelefonoField'
import { emailValido, passwordValida, telefonoValido, telefonoInternacional } from '../utils/validaciones'
function Registro({ onRegister, onCancel }) {
  const [form, setForm] = useState({ nombre: '', apellido: '', email: '', password: '', confirmarPassword: '', direccion: '', codigoArea: '', numeroTelefono: '' })
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)
  function cambiar(campo, valor) { setForm(actual => ({ ...actual, [campo]: valor })); setError('') }
  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setMensaje('')
    if (form.nombre.trim().length < 2 || form.apellido.trim().length < 2) return setError('Nombre y apellido deben tener al menos 2 caracteres.')
    if (!emailValido(form.email)) return setError('Ingresá un email válido.')
    if (!passwordValida(form.password)) return setError('La contraseña debe tener 8 caracteres, mayúscula, minúscula, número y símbolo.')
    if (form.password !== form.confirmarPassword) return setError('Las contraseñas no coinciden.')
    if (!form.direccion.trim()) return setError('Ingresá una dirección.')
    if (!telefonoValido(form.codigoArea, form.numeroTelefono)) return setError('Ingresá un celular argentino válido: área sin 0 y número sin 15, 10 dígitos en total.')
    setCargando(true)
    try {
      const resultado = await onRegister({ nombre: form.nombre.trim(), apellido: form.apellido.trim(), email: form.email.trim().toLowerCase(), password: form.password, direccion: form.direccion.trim(), telefono: telefonoInternacional(form.codigoArea, form.numeroTelefono) })
      if (resultado?.confirmationRequired) setMensaje('Si el correo puede registrarse, recibirás un mensaje de confirmación. Revisá también spam.')
    } catch (err) { setError(mensajeError(err, 'registro')) }
    finally { setCargando(false) }
  }
  return <div className="login-container"><form className="login-box" onSubmit={handleSubmit}>
    <h1>Crear cuenta de cliente</h1><p>Completá tus datos para registrarte.</p>
    <label htmlFor="registro-nombre">Nombre</label><input id="registro-nombre" value={form.nombre} onChange={e => cambiar('nombre', e.target.value)} minLength={2} maxLength={80} autoComplete="given-name" required />
    <label htmlFor="registro-apellido">Apellido</label><input id="registro-apellido" value={form.apellido} onChange={e => cambiar('apellido', e.target.value)} minLength={2} maxLength={80} autoComplete="family-name" required />
    <label htmlFor="registro-email">Email</label><input id="registro-email" type="email" value={form.email} onChange={e => cambiar('email', e.target.value)} maxLength={254} autoComplete="email" required />
    <label htmlFor="registro-password">Contraseña</label><PasswordField id="registro-password" value={form.password} onChange={v => cambiar('password', v)} required />
    <PasswordRequirements password={form.password} />
    <label htmlFor="registro-confirmar">Confirmar contraseña</label><PasswordField id="registro-confirmar" value={form.confirmarPassword} onChange={v => cambiar('confirmarPassword', v)} required />
    {form.confirmarPassword && <p className={form.password === form.confirmarPassword ? 'requisito-valido' : 'requisito-error'}>{form.password === form.confirmarPassword ? '✓ Las contraseñas coinciden' : '✗ Las contraseñas no coinciden'}</p>}
    <label htmlFor="registro-direccion">Dirección</label><input id="registro-direccion" value={form.direccion} onChange={e => cambiar('direccion', e.target.value)} autoComplete="street-address" required />
    <label>Celular argentino</label><TelefonoField codigoArea={form.codigoArea} numeroTelefono={form.numeroTelefono} onArea={v => cambiar('codigoArea', v)} onNumero={v => cambiar('numeroTelefono', v)} /><small>Ejemplo: +54 9 | 11 | 12345678</small>
    {error && <p className="error" role="alert">{error}</p>}{mensaje && <p role="status">{mensaje}</p>}
    <button type="submit" disabled={cargando}>{cargando ? 'Registrando...' : 'Registrarme'}</button><button type="button" onClick={onCancel} disabled={cargando}>Volver</button>
  </form></div>
}
export default Registro
