import IndicadorCarga from '../components/IndicadorCarga'
import { useRef, useState } from 'react'
import DomicilioEditor from '../components/DomicilioEditor'
import TelefonoField from '../components/TelefonoField'
import SeguridadCuenta from '../components/SeguridadCuenta'
import { formatearTelefono, separarTelefono, telefonoInternacional, telefonoValido } from '../utils/validaciones'
import { mensajeError } from '../utils/mensajesError'

const datosDeUsuario = usuario => ({
  nombre: usuario.nombre ?? '',
  apellido: usuario.apellido ?? '',
  ...separarTelefono(usuario.telefono ?? ''),
})

export default function MiPerfil({usuario,onGuardar,onPasswordChanged}){
  const [datos,D]=useState(()=>datosDeUsuario(usuario))
  const [edit,E]=useState(false),[busy,B]=useState(false),[msg,M]=useState('')
  const [error,X]=useState('')
  const [editarDomicilio,S]=useState(false)
  const guardando=useRef(false)

  function iniciarEdicion(e){
    // No permitir el envío del formulario cuando se abre el modo edición.
    e.preventDefault()
    if(guardando.current||editarDomicilio)return
    D(datosDeUsuario(usuario));M('');X('');E(true)
  }
  function cancelar(){
    if(guardando.current)return
    D(datosDeUsuario(usuario));E(false);M('');X('')
  }
  async function save(e){
    e.preventDefault()
    if(!edit||guardando.current||editarDomicilio)return
    M('');X('')
    const nombre=datos.nombre.trim(),apellido=datos.apellido.trim()
    if(nombre.length<2||nombre.length>100||apellido.length<2||apellido.length>100){
      X('Nombre y apellido deben tener entre 2 y 100 caracteres.');return
    }
    if(!telefonoValido(datos.codigoArea,datos.numeroTelefono)){
      X('Ingresá un celular argentino válido: área sin 0 y número sin 15.');return
    }
    guardando.current=true;B(true)
    try{
      await onGuardar({nombre,apellido,telefono:telefonoInternacional(datos.codigoArea,datos.numeroTelefono)})
      E(false);M('Datos guardados.')
    }catch(err){X(mensajeError(err,'perfil'))}
    finally{guardando.current=false;B(false)}
  }

  if(usuario.esAdministrador)return <main className="contenido envio-admin perfil-cliente">
    <h1>Mi perfil</h1><p>Administrá la seguridad de tu cuenta.</p>
    <section className="envio-panel">
      <h2>Datos personales</h2>
      <div className="perfil-campos">
        <label>Nombre<input disabled value={usuario.nombre??''}/></label>
        <label>Apellido<input disabled value={usuario.apellido??''}/></label>
        <label>Correo electrónico<input disabled value={usuario.email??''}/></label>
        <label>Rol<input disabled value="Administrador"/></label>
      </div>
    </section>
    <SeguridadCuenta {...{usuario,onPasswordChanged}}/>
  </main>
  return <main className="contenido envio-admin perfil-cliente">
    <h1>Mi perfil</h1><p>Administrá tus datos personales y tu domicilio habitual.</p>
    <form className="envio-panel" onSubmit={save}>
      <h2>Datos personales</h2>
      <div className="perfil-campos">
        <label>Nombre<input required maxLength={100} autoComplete="given-name" disabled={!edit||busy} value={edit?datos.nombre:usuario.nombre??''} onChange={e=>D(a=>({...a,nombre:e.target.value}))}/></label>
        <label>Apellido<input required maxLength={100} autoComplete="family-name" disabled={!edit||busy} value={edit?datos.apellido:usuario.apellido??''} onChange={e=>D(a=>({...a,apellido:e.target.value}))}/></label>
        {edit?<div><span className="form-etiqueta">Celular argentino</span><TelefonoField codigoArea={datos.codigoArea} numeroTelefono={datos.numeroTelefono} disabled={busy} onArea={v=>D(a=>({...a,codigoArea:v}))} onNumero={v=>D(a=>({...a,numeroTelefono:v}))}/><small>Área sin 0 · número sin 15</small></div>:<label>Celular argentino<input disabled value={formatearTelefono(usuario.telefono??'')}/></label>}
        <label>Correo electrónico<input type="email" disabled value={usuario.email??''}/></label>
      </div>
      <div className="perfil-acciones">
        {edit?<>
          <button key="guardar" type="submit" className="envio-guardar" disabled={busy}>{busy?<IndicadorCarga compacto texto="Guardando…"/>:'Guardar datos'}</button>
          <button key="cancelar" type="button" disabled={busy} onClick={cancelar}>Cancelar</button>
        </>:<button key="editar" type="button" disabled={editarDomicilio} onClick={iniciarEdicion}>Editar datos personales</button>}
      </div>
      {msg&&<p role="status">{msg}</p>}
      {error&&<p role="alert" className="error">{error}</p>}
    </form>
    <section className="envio-panel">
      <h2>Mi domicilio</h2>
      <p>{usuario.direccion||'Todavía no guardaste un domicilio.'}</p>
      {usuario.domicilioBusqueda?<small>✓ Domicilio seleccionado</small>:<small>Buscá y seleccioná tu domicilio para cotizar envíos automáticamente.</small>}
      {usuario.referencias&&<p>{usuario.referencias}</p>}
      {editarDomicilio?<DomicilioEditor value={usuario} onCancel={()=>S(false)} onSave={async d=>{await onGuardar(d);S(false)}}/>:<button type="button" disabled={edit||busy} onClick={()=>{M('');X('');S(true)}}>Modificar domicilio</button>}
    </section>
    <SeguridadCuenta {...{usuario,onPasswordChanged}} disabled={edit||busy||editarDomicilio}/>
  </main>
}
