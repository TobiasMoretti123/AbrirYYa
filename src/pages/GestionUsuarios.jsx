import Modal, { AccionesModal } from '../components/Modal'
import { mensajeError } from '../utils/mensajesError'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { operarUsuarios } from '../services/adminUsuarios'
import PasswordField from '../components/PasswordField'
import PasswordRequirements from '../components/PasswordRequirements'
import TelefonoField from '../components/TelefonoField'
import { emailValido, passwordValida, separarTelefono, telefonoValido, telefonoInternacional } from '../utils/validaciones'

const VACIO = { nombre: '', apellido: '', email: '', password: '', confirmarPassword: '', direccion: '', codigoArea: '', numeroTelefono: '', es_administrador: false }

function GestionUsuarios({ usuario }) {
  const [usuarios, setUsuarios] = useState([])
  const [busqueda, setBusqueda] = useState('')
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

  const filtrados = useMemo(() => usuarios.filter(u =>
    `${u.nombre} ${u.apellido} ${u.email} ${u.es_administrador ? 'administrador' : 'cliente'}`
      .toLowerCase().includes(busqueda.trim().toLowerCase())
  ), [usuarios, busqueda])

  function abrirNuevo() { setEliminando(null); setEditando(null); setFormulario({ ...VACIO }); setError(''); setMensaje('') }
  function abrirEdicion(u) {
    setEliminando(null)
    setEditando(u.id)
    setFormulario({ nombre: u.nombre, apellido: u.apellido, email: u.email, password: '', confirmarPassword: '', direccion: u.direccion ?? '', ...separarTelefono(u.telefono ?? ''), es_administrador: u.es_administrador })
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
    if ((!editando || formulario.password) && formulario.password !== formulario.confirmarPassword) return setError('Las contraseñas no coinciden.')
    if (!formulario.es_administrador && (!telefonoValido(formulario.codigoArea, formulario.numeroTelefono))) return setError('El cliente necesita celular argentino válido (área sin 0, número sin 15).')
    setGuardando(true)
    try {
      const datos = { ...formulario, nombre: formulario.nombre.trim(), apellido: formulario.apellido.trim(), email: formulario.email.trim().toLowerCase(), direccion: formulario.es_administrador ? '' : formulario.direccion.trim(), telefono: formulario.es_administrador ? '' : telefonoInternacional(formulario.codigoArea, formulario.numeroTelefono) }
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

  return <main className="contenido abm">
    <div className="abm-encabezado"><div><h1>Gestionar usuarios</h1><p>Clientes y administradores registrados en Supabase.</p></div><button className="abm-primario" onClick={abrirNuevo} disabled={guardando || cargando}>+ Agregar usuario</button></div>
    {error && !formulario && !eliminando && <p className="abm-alerta abm-error" role="alert">{error}</p>}
    {mensaje && <p className="abm-alerta abm-exito" role="status">{mensaje}</p>}
    <section className="abm-panel">
      <div className="abm-barra"><input aria-label="Buscar usuarios" placeholder="Buscar por nombre, email o rol..." value={busqueda} onChange={e => setBusqueda(e.target.value)} /><button onClick={cargar} disabled={cargando || guardando}>Actualizar lista</button><span>{filtrados.length} usuario(s)</span></div>
      <div className="abm-tabla-contenedor"><table className="abm-tabla"><thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Dirección</th><th>Teléfono</th><th>Acciones</th></tr></thead><tbody>
        {cargando ? <tr><td colSpan="6">Cargando usuarios...</td></tr> : filtrados.length === 0 ? <tr><td colSpan="6">No se encontraron usuarios.</td></tr> : filtrados.map(u => <tr key={u.id}>
          <td><strong>{u.nombre} {u.apellido}</strong>{u.id === usuario.id && <small className="abm-propio"> (vos)</small>}</td><td>{u.email}</td><td><span className={`abm-rol ${u.es_administrador ? 'abm-admin' : ''}`}>{u.es_administrador ? 'Administrador' : 'Cliente'}</span></td><td>{u.direccion || '—'}</td><td>{u.telefono || '—'}</td>
          <td><div className="abm-acciones"><button onClick={() => abrirEdicion(u)} disabled={guardando}>Modificar</button><button className="abm-peligro" onClick={() => pedirEliminar(u)} disabled={guardando || u.id === usuario.id} title={u.id === usuario.id ? 'No podés eliminar tu propia cuenta' : 'Eliminar usuario'}>Eliminar</button></div></td>
        </tr>)}
      </tbody></table></div>
    </section>
    {formulario && <Modal titulo={editando ? 'Modificar usuario' : 'Agregar usuario'} size="ancho" onClose={cerrar} busy={guardando}
      onSubmit={guardar} error={error} footer={<AccionesModal onClose={cerrar} busy={guardando} texto={editando ? 'Guardar cambios' : 'Crear usuario'}/>}>
      <fieldset disabled={guardando} className="abm-formulario modal-user-grid">
        <label>Nombre<input required maxLength="100" value={formulario.nombre} onChange={e => cambiar('nombre', e.target.value)} /></label>
        <label>Apellido<input required maxLength="100" value={formulario.apellido} onChange={e => cambiar('apellido', e.target.value)} /></label>
        <label>Email<input required type="email" value={formulario.email} onChange={e => cambiar('email', e.target.value)} /></label>
        <label>Rol<select value={formulario.es_administrador ? 'admin' : 'cliente'} onChange={e => cambiar('es_administrador', e.target.value === 'admin')} disabled={editando === usuario.id}><option value="cliente">Cliente</option><option value="admin">Administrador</option></select></label>
        {!formulario.es_administrador && <><label>Dirección (opcional)<input value={formulario.direccion} onChange={e => cambiar('direccion', e.target.value)} /></label><div><label>Celular argentino</label><TelefonoField codigoArea={formulario.codigoArea} numeroTelefono={formulario.numeroTelefono} onArea={v => cambiar('codigoArea', v)} onNumero={v => cambiar('numeroTelefono', v)} /><small>Ejemplo: +54 9 | 11 | 12345678</small></div></>}
        <div className="abm-password"><label htmlFor="abm-password">{editando ? 'Nueva contraseña (opcional)' : 'Contraseña'}</label><PasswordField id="abm-password" value={formulario.password} onChange={v => cambiar('password', v)} required={!editando} />{(!editando || formulario.password) && <PasswordRequirements password={formulario.password} />}</div>
        <div className="abm-password"><label htmlFor="abm-confirmar">Confirmar contraseña</label><PasswordField id="abm-confirmar" value={formulario.confirmarPassword} onChange={v => cambiar('confirmarPassword', v)} required={!editando || !!formulario.password} />{formulario.confirmarPassword && <p className={formulario.password === formulario.confirmarPassword ? 'requisito-valido' : 'requisito-error'}>{formulario.password === formulario.confirmarPassword ? '✓ Las contraseñas coinciden' : '✗ Las contraseñas no coinciden'}</p>}</div>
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
