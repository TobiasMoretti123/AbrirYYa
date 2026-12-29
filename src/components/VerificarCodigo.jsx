import {useCaptcha} from './Captcha'
import {useRef,useState,useEffect} from 'react'
import IndicadorCarga from './IndicadorCarga'
import {verificarCodigo,reenviarConfirmacion} from '../services/codigoService'
import {solicitarRecuperacion} from '../services/passwordService'
import {emailValido} from '../utils/validaciones'
import {codigoValido,normalizarCodigo,mensajeErrorCodigo} from '../utils/codigoAuth'

export default function VerificarCodigo({modo='confirmacion',emailInicial='',enviado=false,onVolver}) {
  const recuperacion=modo==='recuperacion'
  const [email,E]=useState(emailInicial),[codigo,C]=useState(''),[error,X]=useState(''),[aviso,A]=useState('')
  const [busy,B]=useState(''),[hasta,H]=useState(()=>enviado?Date.now()+60000:0),[ahora,N]=useState(Date.now)
  const operando=useRef(false)
  const captcha=useCaptcha()
  useEffect(()=>{
    if(hasta<=Date.now())return
    const timer=setInterval(()=>N(Date.now()),1000)
    return ()=>clearInterval(timer)
  },[hasta])
  const espera=Math.max(0,Math.ceil((hasta-ahora)/1000))
  async function verificar(e){
    e.preventDefault()
    if(operando.current)return
    X('');A('')
    if(!emailValido(email)||!codigoValido(codigo)){X('Ingresá tu correo y un código de seis dígitos.');return}
    if(!captcha.listo){X('Completá la verificación de seguridad.');return}
    operando.current=true;B('verificar')
    try{await verificarCodigo(email,codigo,modo,captcha.token);C('')}
    catch(err){X(mensajeErrorCodigo(err))}
    finally{operando.current=false;B('');captcha.reiniciar()}
  }
  async function reenviar(){
    if(operando.current||Date.now()<hasta)return
    X('');A('')
    if(!emailValido(email)){X('Ingresá un correo electrónico válido.');return}
    if(!captcha.listo){X('Completá la verificación de seguridad.');return}
    operando.current=true;B('enviar')
    try{
      if(recuperacion)await solicitarRecuperacion(email,captcha.token)
      else await reenviarConfirmacion(email,captcha.token)
    }catch{/* Mensaje neutro: no revelar si existe la cuenta. */}
    finally{
      C('');N(Date.now());H(Date.now()+60000)
      A('Si corresponde, recibirás un nuevo código. Revisá también la carpeta de spam.')
      operando.current=false;B('');captcha.reiniciar()
    }
  }
  async function volver(){
    if(operando.current)return
    operando.current=true;B('volver');X('')
    try{await onVolver()}catch{X('No pudimos volver al inicio de sesión. Intentá nuevamente.')}
    finally{operando.current=false;B('')}
  }
  return <div className="login-container"><form className="login-box password-auth codigo-auth" onSubmit={verificar}>
    <h1>{recuperacion?'Recuperá tu contraseña':'Confirmá tu correo'}</h1>
    <p>{enviado?'Si corresponde, te enviamos un código por correo.':'Ingresá el código recibido por correo. Si todavía no lo tenés, solicitá uno.'}</p>
    <label htmlFor="codigo-email">Correo electrónico</label>
    <input id="codigo-email" type="email" maxLength={254} autoComplete="email" required disabled={!!busy} value={email} onChange={e=>{E(e.target.value);C('');X('');A('')}}/>
    <label htmlFor="codigo-otp">Código de verificación</label>
    <input id="codigo-otp" className="codigo-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="000000" required disabled={!!busy} value={codigo} onChange={e=>{C(normalizarCodigo(e.target.value));X('')}}/>
    {error&&<p className="error" role="alert">{error}</p>}
    {aviso&&<p className="password-info" role="status">{aviso}</p>}
    {captcha.widget}
    <button type="submit" disabled={!!busy||!codigoValido(codigo)||!captcha.listo}>{busy==='verificar'?<IndicadorCarga compacto texto="Verificando…"/>:'Verificar código'}</button>
    <button type="button" disabled={!!busy||espera>0||!captcha.listo} onClick={reenviar}>{busy==='enviar'?<IndicadorCarga compacto texto="Enviando…"/>:espera>0?'Reenviar código en '+espera+' s':'Enviar un nuevo código'}</button>
    <button type="button" className="password-olvido" disabled={!!busy} onClick={volver}>Volver a iniciar sesión</button>
  </form></div>
}
