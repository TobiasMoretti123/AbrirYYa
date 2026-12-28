import IndicadorCarga from './IndicadorCarga'
import { useRef, useState } from 'react'
import Modal, { AccionesModal } from './Modal'
import PasswordField from './PasswordField'
import CamposPasswordNueva from './CamposPasswordNueva'
import { cambiarPassword } from '../services/passwordService'
import { mensajeErrorPassword, validarPasswordNueva } from '../utils/passwords'

function CambiarPasswordModal({usuario,onClose,onPasswordChanged}) {
  const [actual,A]=useState(''),[password,P]=useState(''),[confirmar,C]=useState('')
  const [busy,B]=useState(false),[error,X]=useState(''),[guardada,G]=useState(false)
  const operando=useRef(false)
  const cerrar=()=>{if(!operando.current && !guardada)onClose()}
  async function salir() {
    try{await onPasswordChanged()}
    catch{X('La contraseña se actualizó, pero falta cerrar la sesión. Volvé a intentar.')}
  }
  async function guardar(e) {
    e.preventDefault()
    if(operando.current)return
    X('')
    if(!guardada){
      const invalida=validarPasswordNueva(password,confirmar,actual)
      if(invalida){X(invalida);return}
    }
    operando.current=true;B(true)
    try{
      if(!guardada){
        await cambiarPassword(usuario.id,actual,password,confirmar)
        G(true);A('');P('');C('')
      }
      await salir()
    }catch(err){X(mensajeErrorPassword(err))}
    finally{operando.current=false;B(false)}
  }
  return <Modal titulo={guardada?'Contraseña actualizada':'Cambiar contraseña'} size="chico" className="password-modal"
    onClose={cerrar} busy={busy||guardada} onSubmit={guardar} noValidate error={error}
    footer={guardada?<button type="submit" className="modal-btn-primario" disabled={busy}>{busy?<IndicadorCarga compacto texto="Cerrando sesión…"/>:'Volver al login'}</button>
      :<AccionesModal onClose={cerrar} busy={busy} texto="Cambiar contraseña" textoBusy="Guardando…"/>}>
    {guardada ? <p>La contraseña se guardó correctamente. Cerrá la sesión para volver a ingresar.</p> : <>
      <p>Por seguridad, te pediremos iniciar sesión nuevamente al terminar.</p>
      <label htmlFor="cambiar-actual">Contraseña actual</label>
      <PasswordField id="cambiar-actual" value={actual} onChange={A} autoComplete="current-password" required disabled={busy}/>
      <CamposPasswordNueva {...{password,confirmar,busy}} onPassword={P} onConfirmar={C} prefijo="cambiar"/>
      <small>¿No la recordás? Cerrá sesión y usá «Olvidé mi contraseña» desde el login.</small>
    </>}
  </Modal>
}

export default function SeguridadCuenta({usuario,onPasswordChanged,disabled=false}){
  const [abierto,S]=useState(false)
  return <section className="envio-panel password-seguridad">
    <h2>Seguridad de la cuenta</h2>
    <p>Podés cambiar tu contraseña cuando quieras.</p>
    <button type="button" disabled={disabled} onClick={()=>S(true)}>Cambiar contraseña</button>
    {abierto&&<CambiarPasswordModal {...{usuario,onPasswordChanged}} onClose={()=>S(false)}/>}
  </section>
}
