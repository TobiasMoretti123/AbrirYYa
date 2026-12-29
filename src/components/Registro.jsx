import {useCaptcha} from './Captcha'
import VerificarCodigo from './VerificarCodigo'
import IndicadorCarga from './IndicadorCarga'
import { mensajeError } from '../utils/mensajesError'
import { useRef, useState } from 'react'
import { domicilioValido } from '../../supabase/functions/_shared/perfiles.mjs'
import BuscadorDomicilio from './BuscadorDomicilio'
import PasswordField from './PasswordField'
import PasswordRequirements from './PasswordRequirements'
import TelefonoField from './TelefonoField'
import { emailValido, passwordValida, telefonoValido, telefonoInternacional } from '../utils/validaciones'
function Registro({ onRegister, onCancel }) {
  const [form, setForm] = useState({ nombre: '', apellido: '', email: '', password: '', confirmarPassword: '', domicilio: null, referencias: '', codigoArea: '', numeroTelefono: '' })
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)
  const enviando = useRef(false)
  const captcha=useCaptcha()
  function cambiar(campo, valor) { setForm(actual => ({ ...actual, [campo]: valor })); setError('') }
  async function handleSubmit(e) {
    e.preventDefault(); if(enviando.current||mensaje)return; setError(''); setMensaje('')
    if (form.nombre.trim().length < 2 || form.apellido.trim().length < 2) return setError('Nombre y apellido deben tener al menos 2 caracteres.')
    if (!emailValido(form.email)) return setError('Ingresá un email válido.')
    if (!passwordValida(form.password)) return setError('La contraseña debe tener 8 caracteres, mayúscula, minúscula, número y símbolo.')
    if (new TextEncoder().encode(form.password).length > 72) return setError('La contraseña es demasiado larga. Usá hasta 72 bytes.')
    if (form.password !== form.confirmarPassword) return setError('Las contraseñas no coinciden.')
    if (!telefonoValido(form.codigoArea, form.numeroTelefono)) return setError('Ingresá un celular argentino válido: área sin 0 y número sin 15, 10 dígitos en total.')
    if (!domicilioValido(form.domicilio?.direccion??'',form.domicilio?.busqueda??null,form.referencias.trim(),true)) return setError('Buscá y seleccioná tu domicilio antes de registrarte.')
    if(!captcha.listo)return setError('Completá la verificación de seguridad.')
    enviando.current=true; setCargando(true)
    try {
      const resultado = await onRegister({ nombre: form.nombre.trim(), apellido: form.apellido.trim(), email: form.email.trim().toLowerCase(), password: form.password, direccion: form.domicilio.direccion, domicilioBusqueda: form.domicilio.busqueda, referencias: form.referencias.trim(), telefono: telefonoInternacional(form.codigoArea, form.numeroTelefono), captchaToken:captcha.token })
      if (resultado?.confirmationRequired) {setForm(a=>({...a,password:'',confirmarPassword:''}));setMensaje('Si el correo puede registrarse, recibirás un mensaje de confirmación. Revisá también spam.');}
    } catch (err) { setError(mensajeError(err, 'registro')) }
    finally { enviando.current=false; setCargando(false);captcha.reiniciar() }
  }
  if(mensaje)return <VerificarCodigo modo="confirmacion" emailInicial={form.email} enviado onVolver={onCancel}/>
  return <div className="login-container"><form className="login-box registro-box" onSubmit={handleSubmit}>
    <h1>Crear cuenta de cliente</h1><p>Completá tus datos para registrarte.</p>
    <fieldset disabled={cargando} className="registro-grid">
      <label htmlFor="registro-nombre">Nombre<input id="registro-nombre" value={form.nombre} onChange={e => cambiar('nombre', e.target.value)} minLength={2} maxLength={100} autoComplete="given-name" required /></label>
      <label htmlFor="registro-apellido">Apellido<input id="registro-apellido" value={form.apellido} onChange={e => cambiar('apellido', e.target.value)} minLength={2} maxLength={100} autoComplete="family-name" required /></label>
      <label htmlFor="registro-email">Email<input id="registro-email" type="email" value={form.email} onChange={e => cambiar('email', e.target.value)} maxLength={254} autoComplete="email" required /></label>
      <div><span className="form-etiqueta">Celular argentino</span><TelefonoField codigoArea={form.codigoArea} numeroTelefono={form.numeroTelefono} onArea={v => cambiar('codigoArea', v)} onNumero={v => cambiar('numeroTelefono', v)} disabled={cargando}/><small>Área sin 0 · número sin 15</small></div>
      <div className="registro-password"><label htmlFor="registro-password">Contraseña</label><PasswordField id="registro-password" value={form.password} onChange={v => cambiar('password', v)} required /><PasswordRequirements password={form.password} /></div>
      <div className="registro-password"><label htmlFor="registro-confirmar">Confirmar contraseña</label><PasswordField id="registro-confirmar" value={form.confirmarPassword} onChange={v => cambiar('confirmarPassword', v)} required />
      {form.confirmarPassword && <p className={form.password === form.confirmarPassword ? 'requisito-valido' : 'requisito-error'}>{form.password === form.confirmarPassword ? '✓ Las contraseñas coinciden' : '✗ Las contraseñas no coinciden'}</p>}</div>
      <div className="registro-domicilio"><h2>Domicilio habitual</h2><BuscadorDomicilio value={form.domicilio} onChange={v=>cambiar('domicilio',v)} disabled={cargando}/>
      <label>Piso, departamento o referencias (opcional)<input value={form.referencias} maxLength={300} onChange={e=>cambiar('referencias',e.target.value)}/></label></div>
    </fieldset>
    {error && <p className="error" role="alert">{error}</p>}
    <p className="registro-aviso-datos">Usamos tus datos para gestionar tu cuenta, comunicarnos con vos y coordinar tus pedidos. Para consultas sobre tus datos, escribinos a <a href="mailto:marketing@abriryya.com">marketing@abriryya.com</a>.</p>
    {captcha.widget}
    <div className="registro-acciones"><button type="button" onClick={onCancel} disabled={cargando}>Volver</button><button type="submit" disabled={cargando||!captcha.listo}>{cargando ? <IndicadorCarga compacto texto="Registrando…" /> : 'Registrarme'}</button></div>
  </form></div>
}
export default Registro
