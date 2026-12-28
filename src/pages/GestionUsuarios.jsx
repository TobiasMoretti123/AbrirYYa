import IndicadorCarga from '../components/IndicadorCarga'
import Modal, { AccionesModal } from '../components/Modal'
import PanelListado from '../components/PanelListado'
import { filtrarUsuariosAdmin } from '../utils/listadosAdmin'
import { mensajeError } from '../utils/mensajesError'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { operarUsuarios } from '../services/adminUsuarios'
import PasswordField from '../components/PasswordField'
import PasswordRequirements from '../components/PasswordRequirements'
import TelefonoField from '../components/TelefonoField'
import BuscadorDomicilio from '../components/BuscadorDomicilio'
import { domicilioValido } from '../../supabase/functions/_shared/perfiles.mjs'
import { emailValido, passwordValida, separarTelefono, telefonoValido, telefonoInternacional, formatearTelefono } from '../utils/validaciones'

const VACIO = { nombre: '', apellido: '', email: '', password: '', confirmarPassword: '', domicilio: null, domicilioActivo: true, referencias: '', codigoArea: '', numeroTelefono: '', es_administrador: false }

function GestionUsuarios({ usuario }) {
  const [usuarios, setUsuarios] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [rol, setRol] = useState('todos')
  const [formulario, setFormulario] = useState(null)
  const [editando, setEditando] = useState(null)
  const [eliminando, setEliminando] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const respuesta = await operarUsuarios('listar')
      setUsuarios(respuesta.usuarios ?? [])
    } catch (e) { setError(mensajeError(e, 'usuarios')) }
    finally { setCargando(false) }
  }, [])

  useEffect(() => { if (usuario?.esAdministrador) cargar() }, [usuario?.esAdministrador, cargar])

  const filtrados = useMemo(() => filtrarUsuariosAdmin(usuarios, busqueda, rol), [usuarios, busqueda, rol])
  const administradores = usuarios.filter(u => u.es_administrador).length

  function abrirNuevo() { setEliminando(null); setEditando(null); setFormulario({ ...VACIO }); setError(''); setMensaje('') }
  function abrirEdicion(u) {
    setEliminando(null)
    setEditando(u.id)
    setFormulario({ nombre: u.nombre, apellido: u.apellido, email: u.email, password: '', confirmarPassword: '', domicilio: u.direccion ? {direccion:u.direccion,busqueda:u.domicilio_busqueda??null} : null, domicilioActivo: !!u.direccion, referencias:u.referencias??'', ...separarTelefono(u.telefono ?? ''), es_administrador: u.es_administrador })
    setError(''); setMensaje('')
  }
  function cambiar(campo, valor) { setFormulario(actual => ({ ...actual, [campo]: valor })); setError('') }
  function cerrar() { if (!guardando) { setFormulario(null); setEditando(null); setEliminando(null); setError('') } }
  function pedirEliminar(u) { setEliminando(u); setError(''); setMensaje('') }

  async function guardar(e) {
    e.preventDefault()
    if (guardando) return
    setError(''); setMensaje('')
    if (formulario.nombre.trim().length < 2 || formulario.apellido.trim().length < 2) return setError('Nombre y apellido deben tener al menos 2 caracteres.')
    if (!emailValido(formulario.email)) return setError('Ingresá un email válido.')
    if ((!editando || formulario.password) && !passwordValida(formulario.password)) return setError('La contraseña debe tener 8 caracteres, mayúscula, minúscula, número y símbolo.')
    if (formulario.password !== formulario.confirmarPassword) return setError('Las contraseñas no coinciden.')
    if (!formulario.es_administrador && (!telefonoValido(formulario.codigoArea, formulario.numeroTelefono))) return setError('El cliente necesita celular argentino válido (área sin 0, número sin 15).')
    const domicilio = !formulario.es_administrador && formulario.domicilioActivo ? formulario.domicilio : null
    const referencias = domicilio ? formulario.referencias.trim() : ''
    if(!formulario.es_administrador && formulario.domicilioActivo && !domicilio?.direccion) return setError('Seleccioná un domicilio o elegí dejarlo sin domicilio.')
    if(!domicilioValido(domicilio?.direccion??'',domicilio?.busqueda??null,referencias)) return setError('Revisá los datos del domicilio.')
    setGuardando(true)
    try {
      const datos = { ...formulario, nombre: formulario.nombre.trim(), apellido: formulario.apellido.trim(), email: formulario.email.trim().toLowerCase(), direccion: domicilio?.direccion??'', domicilio_busqueda: domicilio?.busqueda??null, referencias, telefono: formulario.es_administrador ? '' : telefonoInternacional(formulario.codigoArea, formulario.numeroTelefono) }
      delete datos.domicilio
      delete datos.domicilioActivo
      delete datos.confirmarPassword
      delete datos.codigoArea
      delete datos.numeroTelefono
      await operarUsuarios(editando ? 'modificar' : 'crear', { id: editando ?? undefined, usuario: datos })
      setFormulario(null); setEditando(null)
      await cargar()
      setMensaje(editando ? 'Usuario modificado correctamente.' : 'Usuario creado correctamente.')
    } catch (e) { setError(mensajeError(e, 'usuarios')) }
    finally { setGuardando(false) }
  }

  async function borrar() {
    const u = eliminando
    if (!u || guardando || u.id === usuario.id) return
    setError(''); setMensaje(''); setGuardando(true)
    try {
      await operarUsuarios('eliminar', { id: u.id })
      setEliminando(null)
      await cargar()
      setMensaje('Usuario eliminado correctamente.')
    } catch (e) { setError(mensajeError(e, 'usuarios')) }
    finally { setGuardando(false) }
  }

  if (!usuario?.esAdministrador) return <main className="contenido"><h1>Acceso restringido</h1></main>

  return <main className="contenido abm admin-listado-pagina">
    <div className="admin-listado-titulo">
      <div><h1>Gestionar usuarios</h1><p>Clientes y administradores registrados.</p></div>
      <button className="abm-primario" onClick={abrirNuevo} disabled={guardando || cargando}>+ Agregar usuario</button>
    </div>
    {error && !formulario && !eliminando && <p className="abm-alerta abm-error admin-listado-aviso" role="alert">{error}</p>}
    {mensaje && <p className="abm-alerta abm-exito admin-listado-aviso" role="status">{mensaje}</p>}
    <PanelListado etiqueta="Listado de usuarios" reiniciar={JSON.stringify([busqueda,rol])}
      controles={<>
        <label className="admin-listado-busqueda">Buscar usuario<input type="search" placeholder="Nombre, email, teléfono…" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label>
        <label>Rol<select value={rol} onChange={e=>setRol(e.target.value)}><option value="todos">Todos</option><option value="cliente">Clientes</option><option value="admin">Administradores</option></select></label>
        <button type="button" onClick={cargar} disabled={cargando || guardando}>Actualizar lista</button>
      </>}
      resumen={<><strong>{cargando ? 'Cargando usuarios' : `${filtrados.length} de ${usuarios.length} usuarios`}</strong>{!cargando&&<span>{usuarios.length-administradores} clientes · {administradores} administradores</span>}</>}>
      <table className="abm-tabla admin-listado-tabla admin-usuarios-tabla">
        <thead><tr><th scope="col">Usuario y email</th><th scope="col">Rol</th><th scope="col">Teléfono y dirección</th><th scope="col">Acciones</th></tr></thead>
        <tbody>
          {cargando ? <tr><td colSpan={4}><IndicadorCarga texto="Cargando usuarios…" /></td></tr> : filtrados.length === 0 ? <tr><td colSpan={4}>{error ? "No pudimos obtener la lista. Actualizá para reintentar." : "No se encontraron usuarios."}</td></tr> : filtrados.map(u => <tr key={u.id}>
            <td><strong>{u.nombre} {u.apellido}</strong>{u.id === usuario.id && <small className="admin-propio"> (vos)</small>}<small className="admin-dato">{u.email}</small></td>
            <td><span className={`abm-rol ${u.es_administrador ? 'abm-admin' : ''}`}>{u.es_administrador ? 'Administrador' : 'Cliente'}</span></td>
            <td>{u.telefono ? formatearTelefono(u.telefono) : '—'}{u.direccion && <small className="admin-dato">{u.direccion}</small>}</td>
            <td><div className="abm-acciones"><button onClick={() => abrirEdicion(u)} disabled={guardando}>Modificar</button><button className="abm-peligro" onClick={() => pedirEliminar(u)} disabled={guardando || u.id === usuario.id} title={u.id === usuario.id ? 'No podés eliminar tu propia cuenta' : 'Eliminar usuario'}>Eliminar</button></div></td>
          </tr>)}
        </tbody>
      </table>
    </PanelListado>
    {formulario && <Modal titulo={editando ? 'Modificar usuario' : 'Agregar usuario'} size="ancho" onClose={cerrar} busy={guardando}
      onSubmit={guardar} error={error} footer={<AccionesModal onClose={cerrar} busy={guardando} texto={editando ? 'Guardar cambios' : 'Crear usuario'}/>}>
      <fieldset disabled={guardando} className="abm-formulario modal-user-grid">
        <label>Nombre<input required maxLength="100" value={formulario.nombre} onChange={e => cambiar('nombre', e.target.value)} /></label>
        <label>Apellido<input required maxLength="100" value={formulario.apellido} onChange={e => cambiar('apellido', e.target.value)} /></label>
        <label>Email<input required type="email" value={formulario.email} onChange={e => cambiar('email', e.target.value)} /></label>
        <label>Rol<select value={formulario.es_administrador ? 'admin' : 'cliente'} onChange={e => cambiar('es_administrador', e.target.value === 'admin')} disabled={editando === usuario.id}><option value="cliente">Cliente</option><option value="admin">Administrador</option></select></label>
        {!formulario.es_administrador && <div className="abm-telefono"><span className="form-etiqueta">Celular argentino</span><TelefonoField codigoArea={formulario.codigoArea} numeroTelefono={formulario.numeroTelefono} onArea={v => cambiar('codigoArea', v)} onNumero={v => cambiar('numeroTelefono', v)} disabled={guardando}/><small>Área sin 0 · número sin 15</small></div>}

        <div className="abm-password"><label htmlFor="abm-password">{editando ? 'Nueva contraseña (opcional)' : 'Contraseña'}</label><PasswordField id="abm-password" value={formulario.password} onChange={v => cambiar('password', v)} required={!editando} />{(!editando || formulario.password) && <PasswordRequirements password={formulario.password} />}</div>
        <div className="abm-password"><label htmlFor="abm-confirmar">Confirmar contraseña</label><PasswordField id="abm-confirmar" value={formulario.confirmarPassword} onChange={v => cambiar('confirmarPassword', v)} required={!editando || !!formulario.password} />{formulario.confirmarPassword && <p className={formulario.password === formulario.confirmarPassword ? 'requisito-valido' : 'requisito-error'}>{formulario.password === formulario.confirmarPassword ? '✓ Las contraseñas coinciden' : '✗ Las contraseñas no coinciden'}</p>}</div>
        {!formulario.es_administrador && <div className="abm-domicilio">
          <div className="abm-domicilio-titulo"><strong>Domicilio del cliente <small>(opcional)</small></strong>
            <button type="button" className="modal-btn-secundario" onClick={()=>{setFormulario(a=>({...a,domicilioActivo:!a.domicilioActivo,domicilio:null,referencias:''}));setError('')}}>{formulario.domicilioActivo?'Dejar sin domicilio':'Agregar domicilio'}</button>
          </div>
          {formulario.domicilioActivo&&<><BuscadorDomicilio value={formulario.domicilio} onChange={v=>cambiar('domicilio',v)} disabled={guardando}/>
            <label>Piso, departamento o referencias (opcional)<input maxLength={300} value={formulario.referencias} onChange={e=>cambiar('referencias',e.target.value)}/></label></>}
        </div>}

      </fieldset>
    </Modal>}
    {eliminando && <Modal titulo="Eliminar usuario" size="chico" onClose={cerrar} busy={guardando} error={error} alert
      footer={<AccionesModal onClose={cerrar} busy={guardando} texto="Eliminar" textoBusy="Eliminando…" peligro onConfirm={borrar}/>}>
      <p>¿Eliminar definitivamente a <strong>{eliminando.nombre} {eliminando.apellido}</strong> ({eliminando.email})?</p>
      <p>Esta acción también elimina su acceso a la aplicación.</p>
    </Modal>}
  </main>
}
export default GestionUsuarios
