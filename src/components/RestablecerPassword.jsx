import VerificarCodigo from './VerificarCodigo'
import IndicadorCarga from './IndicadorCarga'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../services/supabase'
import { restablecerPassword, cerrarSesionPassword } from '../services/passwordService'
import { validarPasswordNueva, mensajeErrorPassword } from '../utils/passwords'
import CamposPasswordNueva from './CamposPasswordNueva'

export default function RestablecerPassword({usuarioId,onFinalizar}) {
  const [listo,L]=useState(false),[password,P]=useState(''),[confirmar,C]=useState('')
  const [error,X]=useState(''),[busy,B]=useState(false),[guardada,G]=useState(false)
  const operando=useRef(false)
  // El SDK procesa la URL de forma asíncrona. La ausencia de un evento
  // válido nunca se sustituye con una sesión corriente ni una marca de URL.
  useEffect(()=>{
    let activo=true, timer
    supabase.auth.getSession().catch(()=>{}).finally(()=>{
      if(activo) timer=setTimeout(()=>L(true),1000)
    })
    return ()=>{activo=false;clearTimeout(timer)}
  },[])
  const cerrar=async (exito)=>{
    await cerrarSesionPassword(exito?'global':'local')
    onFinalizar(exito)
  }
  async function guardar(e) {
    e.preventDefault()
    if(operando.current || !usuarioId || guardada)return
    X('')
    const invalida=validarPasswordNueva(password,confirmar)
    if(invalida){X(invalida);return}
    operando.current=true;B(true)
    try{
      await restablecerPassword(usuarioId,password,confirmar)
      G(true);P('');C('')
      try{await cerrar(true)}catch{X('La contraseña se actualizó, pero falta cerrar la sesión. Tocá Volver al inicio de sesión para reintentar.')}
    }catch(err){X(mensajeErrorPassword(err))}
    finally{operando.current=false;B(false)}
  }
  async function salir() {
    if(operando.current)return
    operando.current=true;B(true);X('')
    try{await cerrar(guardada)}
    catch{X('No pudimos cerrar la sesión. Revisá tu conexión e intentá nuevamente.')}
    finally{operando.current=false;B(false)}
  }
  if(listo&&!usuarioId&&!guardada)return <VerificarCodigo modo="recuperacion" onVolver={()=>cerrar(false)}/>
  return <div className="login-container"><form className="login-box password-auth" onSubmit={guardar}>
    <h1>{guardada?'¡Contraseña actualizada!':'Creá una nueva contraseña'}</h1>
    {guardada ? <p>Ya podés ingresar con tu nueva contraseña.</p>
      : usuarioId ? <>
        <p>Elegí una contraseña segura para volver a ingresar a Abrir Y Ya.</p>
        <CamposPasswordNueva {...{password,confirmar,busy}} onPassword={P} onConfirmar={C} prefijo="restablecer"/>
        <button type="submit" disabled={busy}>{busy?<IndicadorCarga compacto texto="Guardando…"/>:'Guardar nueva contraseña'}</button>
      </> : listo ? <div role="alert" className="password-info"><strong>El enlace no está disponible</strong><p>Puede haber vencido, ya haberse usado o haberse abierto una sesión diferente. Volvé al login y solicitá otro.</p></div>
      : <IndicadorCarga texto="Comprobando la recuperación…" />}
    {error&&<p className="error" role="alert">{error}</p>}
    <button type="button" disabled={busy||(!usuarioId&&!listo&&!guardada)} onClick={salir}>{busy?<IndicadorCarga compacto texto="Procesando…"/>:guardada?'Volver al inicio de sesión':usuarioId?'Cancelar y volver al login':'Volver a iniciar sesión'}</button>
  </form></div>
}
