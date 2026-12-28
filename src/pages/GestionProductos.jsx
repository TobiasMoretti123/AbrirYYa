import IndicadorCarga from '../components/IndicadorCarga'
import Modal, { AccionesModal } from '../components/Modal'
import ImagenModal from '../components/ImagenModal'
import PanelListado from '../components/PanelListado'
import { categoriaProducto, filtrarCatalogoAdmin } from '../utils/listadosAdmin'

import { filasIniciales, presentacionesActivas, presentacionesValidas, unidadPresentacion, valorPresentacion, limitePresentacion, MAX_PRESENTACIONES } from '../utils/presentaciones'
import { useEffect, useState } from 'react'
import {
  cargarCatalogo,
  guardarCatalogoCompleto,
  desactivarProducto,
  subirImagen,
  moneda
} from '../services/productoService'

import { mensajeError } from '../utils/mensajesError'

const CORTES = [
  'Picado',
  'Juliana',
  'Pluma',
  'Cubo',
  'Rodaja',
  'Rodajas',
  'Láminas',
  'Española',
  'Bastón',
  'Rústica',
  'Rallada',
  'Cuartos',
  'Hoja',
  'Arbolitos'
]

function formularioVacio(categoria = 'vegetal') {
  return {
    id: null,
    nombre: '',
    categoria,
    ingredientes: '',
    activo: true,
    cortes: categoria === 'mix' ? ['Mix'] : [],
    unidad: 'gramos',
    presentaciones: filasIniciales(categoria,'gramos'),
    imagenes: {},
    archivos: {}
  }
}

export default function GestionProductos() {

  const [data, setData] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('todos')
  const [estado, setEstado] = useState('todos')
  const [form, setForm] = useState(null)
  const [eliminar, setEliminar] = useState(null)
  const [imagenCorte, setImagenCorte] = useState('')

  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)
  const [intentoCarga, setIntentoCarga] = useState(0)

  async function cargar() {
    const resultado = await cargarCatalogo()
    setData(resultado)
  }

  useEffect(() => {
    let activo = true
    setError('')
    cargarCatalogo().then(catalogo => { if (activo) setData(catalogo) })
      .catch(err => { if (activo) setError(mensajeError(err, 'productos')) })
    return () => { activo = false }
  }, [intentoCarga])

  function cambiar(campo, valor) {
    setForm(actual => ({
      ...actual,
      [campo]: valor
    }))
    setError('')
  }

  function nuevoProducto(tipo = 'vegetal') {
    setError('')
    setMensaje('')
    setEliminar(null)
    setImagenCorte(tipo === 'mix' ? 'Mix' : '')
    setForm(formularioVacio(tipo))
  }

  function cortesDisponibles(vegetalId) {
    return data.cortes.filter(c =>
      c.vegetal_id === vegetalId &&
      data.productos.some(p =>
        p.corte_id === c.id && p.activo
      )
    )
  }

  function editarProducto(vegetal) {
    const tipo = categoriaProducto(vegetal)
    const cortes = cortesDisponibles(vegetal.id)

    const todosLosCortes = data.cortes.filter(
      c => c.vegetal_id === vegetal.id
    )

    const precios = presentacionesActivas(data.precios).filter(
      p => p.vegetal_id === vegetal.id
    )

    setError('')
    setMensaje('')
    setEliminar(null)

    setImagenCorte(tipo === 'mix' ? 'Mix' : (cortes[0]?.corte ?? ''))
    setForm({
      ...formularioVacio(tipo),
      id: vegetal.id,
      nombre: vegetal.nombre,
      activo: vegetal.activo,
      ingredientes: vegetal.ingredientes ?? '',
      cortes: tipo === 'mix' ? ['Mix'] : cortes.map(c => c.corte),

      unidad: unidadPresentacion(precios[0]),
      presentaciones: precios.length ? precios.sort((a,b)=>valorPresentacion(a)-valorPresentacion(b)).map(p=>({valor:valorPresentacion(p),precio:p.precio})) : filasIniciales(tipo,'gramos'),

      imagenes: tipo === 'mix'
        ? { Mix: (todosLosCortes.find(c => c.corte === 'Mix') ?? todosLosCortes[0])?.imagen ?? null }
        : Object.fromEntries(todosLosCortes.map(c => [c.corte, c.imagen]))
    })
  }

  function cambiarCorte(corte) {
    setForm(actual => ({
      ...actual,
      cortes: actual.cortes.includes(corte)
        ? actual.cortes.filter(c => c !== corte)
        : [...actual.cortes, corte]
    }))

    setError('')
  }

  function cambiarUnidad(unidad) {
    setForm(a=>({...a,unidad, borradores:{...a.borradores,[a.unidad]:a.presentaciones}, presentaciones:a.borradores?.[unidad] ?? filasIniciales(a.categoria,unidad)}))
    setError('')
  }

  function cambiarPresentacion(indice,campo,valor) {
    setForm(a=>({...a,presentaciones:a.presentaciones.map((p,i)=>i===indice?{...p,[campo]:valor}:p)}))
    setError('')
  }

  function seleccionarImagen(corte, archivo) {
    if (!archivo) return

    const formatos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ]

    if (
      !formatos.includes(archivo.type) ||
      archivo.size > 5 * 1024 * 1024
    ) {
      setError(
        'Elegí una imagen JPG, PNG o WebP de hasta 5 MB.'
      )
      return
    }

    setForm(actual => ({
      ...actual,
      archivos: {
        ...actual.archivos,
        [corte]: archivo
      }
    }))

    setError('')
  }

  async function handleGuardar(e) {
    e.preventDefault()
    if (cargando) return

    setError('')
    setMensaje('')

    if (form.nombre.trim().length < 2) {
      return setError(
        'Ingresá un nombre de al menos 2 caracteres.'
      )
    }

    if (form.nombre.trim().length > 80) return setError('El nombre debe tener hasta 80 caracteres.')
    if (form.categoria === 'mix' && !form.ingredientes.trim()) return setError('Completá los ingredientes de la mezcla.')

    if (!form.cortes.length) {
      return setError(
        'Seleccioná al menos un tipo de corte.'
      )
    }

    if (!presentacionesValidas(form.unidad,form.presentaciones)) {
      return setError('Ingresá presentaciones distintas, con cantidades enteras positivas y precios válidos (hasta dos decimales).')
    }

    const duplicado = data.vegetales.some(v =>
      v.id !== form.id &&
      v.nombre.trim().toLowerCase() ===
        form.nombre.trim().toLowerCase()
    )

    if (duplicado) {
      return setError(
        'Ya existe un producto con ese nombre.'
      )
    }

    setCargando(true)

    try {
      const cortes = []

      for (const corte of form.cortes) {
        let imagen = form.imagenes[corte] || null

        if (form.archivos[corte]) {
          imagen = await subirImagen(
            form.archivos[corte]
          )
        }

        cortes.push({
          corte,
          imagen
        })
      }

      await guardarCatalogoCompleto({
        id:form.id,nombre:form.nombre.trim(),activo:form.activo,categoria:form.categoria,
        ingredientes:form.ingredientes.trim(),cortes,unidad:form.unidad,
        presentaciones:form.presentaciones.map(p=>({valor:Number(p.valor),precio:Number(p.precio)}))
      })

      setForm(null)
      await cargar()

      setMensaje(
        'El producto se guardó correctamente.'
      )

    } catch (err) {
      setError(mensajeError(err, 'productos'))
    } finally {
      setCargando(false)
    }
  }

  async function confirmarEliminar() {
    if (!eliminar || cargando) return
    setCargando(true)
    setError('')
    setMensaje('')

    try {
      await desactivarProducto(eliminar.id)

      setEliminar(null)
      await cargar()

      setMensaje(
        'El producto fue retirado del catálogo.'
      )

    } catch (err) {
      setError(mensajeError(err, 'productos'))
    } finally {
      setCargando(false)
    }
  }

  const cerrar = () => { if (!cargando) { setForm(null); setEliminar(null); setError('') } }
  const corteImagen = form?.cortes.includes(imagenCorte) ? imagenCorte : form?.cortes[0]

  const todos = data?.vegetales ?? []
  const vegetales = filtrarCatalogoAdmin(todos, busqueda, categoria, estado)
  const cantidadMixes = todos.filter(v => categoriaProducto(v) === 'mix').length
  const esMix = form?.categoria === 'mix'
  const nombreTipo = esMix ? 'mezcla' : 'producto'

  return (
    <main className="contenido gestion-productos admin-listado-pagina">
      <div className="admin-listado-titulo">
        <div><h1>Gestionar productos</h1><p>Vegetales y mezclas listas para cocinar en un solo catálogo.</p></div>
        <div className="admin-listado-acciones">
          {cargando && !form && !eliminar && <IndicadorCarga compacto texto="Actualizando catálogo…" />}
          <button type="button" onClick={() => nuevoProducto('vegetal')} disabled={cargando || !data}>+ Nuevo vegetal</button>
          <button type="button" className="producto-editar" onClick={() => nuevoProducto('mix')} disabled={cargando || !data}>+ Nueva mezcla</button>
        </div>
      </div>
      {error && !form && !eliminar && <p className="error admin-listado-aviso" role="alert">{error}</p>}
      {mensaje && <p className="producto-exito admin-listado-aviso" role="status">{mensaje}</p>}

      <PanelListado etiqueta="Catálogo de vegetales y mezclas" reiniciar={JSON.stringify([busqueda, categoria, estado])}
        controles={<>
          <label className="admin-listado-busqueda">Buscar producto<input type="search" placeholder="Nombre o ingrediente…" value={busqueda} onChange={e => setBusqueda(e.target.value)}/></label>
          <label>Tipo<select value={categoria} onChange={e=>setCategoria(e.target.value)}><option value="todos">Todos</option><option value="vegetal">Vegetales</option><option value="mix">Mezclas</option></select></label>
          <label>Estado<select value={estado} onChange={e=>setEstado(e.target.value)}><option value="todos">Todos</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option></select></label>
        </>}
        resumen={<><strong>{data ? <>{vegetales.length} de {todos.length} productos</> : error ? "Catálogo no disponible" : "Cargando catálogo"}</strong>{data&&<span>{todos.length-cantidadMixes} vegetales · {cantidadMixes} mezclas</span>}</>}>
        <table className="producto-tabla admin-listado-tabla admin-catalogo-tabla">
          <thead><tr><th scope="col">Producto</th><th scope="col">Tipo</th><th scope="col">Presentación</th><th scope="col">Precio desde</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
          <tbody>
            {!data ? <tr><td colSpan={6}>{error ? <button type="button" onClick={()=>{setError('');setIntentoCarga(n=>n+1)}}>Reintentar carga</button> : <IndicadorCarga texto="Cargando productos…" />}</td></tr>
              : !vegetales.length ? <tr><td colSpan={6}>No encontramos productos.</td></tr>
              : vegetales.map(v => {
                const mix = categoriaProducto(v) === 'mix'
                const cortes = cortesDisponibles(v.id)
                const precios = presentacionesActivas(data.precios).filter(p=>p.vegetal_id===v.id)
                return <tr key={v.id}>
                  <td><strong>{v.nombre}</strong></td>
                  <td><span className={`admin-tipo ${mix ? 'admin-tipo-mix' : ''}`}>{mix ? 'Mezcla' : 'Vegetal'}</span></td>
                  <td>{mix ? <span className="admin-ingredientes" title={v.ingredientes}>{v.ingredientes || 'Sin ingredientes'}</span> : `${cortes.length} cortes`}<small>{precios.length} presentaciones · {unidadPresentacion(precios[0])==='personas'?'Por personas':'Por peso'}</small></td>
                  <td className="admin-precio">{precios.length ? moneda(Math.min(...precios.map(p=>Number(p.precio)))) : 'Sin precio'}</td>
                  <td><span className={v.activo?'producto-activo':'producto-inactivo'}>{v.activo?'Activo':'Inactivo'}</span></td>
                  <td><div className="producto-acciones">
                    <button type="button" className="producto-editar" disabled={cargando} onClick={()=>editarProducto(v)}>Modificar</button>
                    <button type="button" className="producto-eliminar" disabled={cargando || !v.activo} onClick={()=>{setForm(null);setEliminar(v);setError('');setMensaje('')}}>Desactivar</button>
                  </div></td>
                </tr>
              })}
          </tbody>
        </table>
      </PanelListado>

      {form && <Modal titulo={form.id ? `Modificar ${nombreTipo}` : `${esMix ? 'Nueva' : 'Nuevo'} ${nombreTipo}`}
        size={esMix ? 'ancho' : 'producto'} busy={cargando} onClose={cerrar} onSubmit={handleGuardar} noValidate
        error={error} footer={<AccionesModal onClose={cerrar} busy={cargando} texto={`Guardar ${nombreTipo}`}/>}>
        <fieldset disabled={cargando} className={esMix ? "modal-mix-grid" : "modal-producto-grid"}>
          <div className="modal-columna">
            <label>{esMix ? 'Nombre de la mezcla' : 'Nombre del vegetal'}<input id="producto-nombre" value={form.nombre} maxLength={80} placeholder={esMix ? "Ejemplo: Mezcla para sopa" : "Ejemplo: Cebolla"} onChange={e => cambiar('nombre', e.target.value)}/></label>
            {esMix ? <label>Ingredientes<textarea rows={3} value={form.ingredientes} onChange={e=>cambiar('ingredientes',e.target.value)}/></label> : <div className="modal-bloque">
              <h3>Cortes disponibles <small>{form.cortes.length} seleccionados</small></h3>
              <div className="modal-cortes-grid">
                {[...new Set([...CORTES, ...form.cortes, ...Object.keys(form.imagenes)])].map(corte => (
                  <label className="modal-check" key={corte}><input type="checkbox" checked={form.cortes.includes(corte)} onChange={() => cambiarCorte(corte)}/>{corte}</label>
                ))}
              </div>
            </div>}
            <div className="modal-bloque">
              <label>Tipo de presentación<select value={form.unidad} onChange={e=>cambiarUnidad(e.target.value)}><option value="gramos">Por peso</option><option value="personas">Por personas</option></select></label>
              <h3>Presentaciones y precios</h3>
              <div className="modal-presentaciones" role="region" aria-label="Presentaciones y precios" tabIndex={0}>
                {form.presentaciones.map((p,i)=><div className="modal-presentacion-fila" key={i}>
                  <label>{form.unidad==='personas'?'Personas':'Gramos'}<input type="number" min="1" max={limitePresentacion(form.unidad)} step="1" value={p.valor} onChange={e=>cambiarPresentacion(i,'valor',e.target.value)}/></label>
                  <label>Precio ($)<input type="number" min="0.01" max="99999999.99" step="0.01" value={p.precio} onChange={e=>cambiarPresentacion(i,'precio',e.target.value)} placeholder="$"/></label>
                  <button type="button" className="producto-eliminar" aria-label={`Quitar presentación ${i+1}`} disabled={form.presentaciones.length<=1} onClick={()=>cambiar('presentaciones',form.presentaciones.filter((_,j)=>j!==i))}>×</button>
                </div>)}
              </div>
              <button type="button" className="producto-editar modal-agregar-presentacion" disabled={form.presentaciones.length>=MAX_PRESENTACIONES} onClick={()=>cambiar('presentaciones',[...form.presentaciones,{valor:'',precio:''}])}>+ Agregar presentación</button>
              {form.id && <small>Al cambiar el tipo o quitar una presentación, las anteriores dejan de venderse. Los pedidos históricos se conservan.</small>}
              {!esMix && <small>Los mismos precios se aplican a todos los cortes.</small>}
            </div>
            <label className="modal-check"><input type="checkbox" checked={form.activo} onChange={e => cambiar('activo', e.target.checked)}/> Disponible para la venta</label>
          </div>
          <div className="modal-columna modal-columna-imagen">
            <h3>{esMix ? 'Imagen de la mezcla' : 'Imágenes por corte'}</h3>
            {corteImagen ? <>
              {!esMix && <label>Corte
                <select value={corteImagen} onChange={e => setImagenCorte(e.target.value)}>
                  {form.cortes.map(corte => <option key={corte} value={corte}>{corte}{form.archivos[corte] || form.imagenes[corte] ? ' · con imagen' : ''}</option>)}
                </select>
              </label>}
              <ImagenModal key={corteImagen} archivo={form.archivos[corteImagen]} ruta={form.imagenes[corteImagen]} alt={esMix ? form.nombre || 'Mezcla' : corteImagen}
                onFile={archivo => seleccionarImagen(corteImagen, archivo)}
                onRemove={() => setForm(a => ({...a, imagenes:{...a.imagenes,[corteImagen]:null}, archivos:{...a.archivos,[corteImagen]:null}}))}/>
              {!esMix && <small>{form.cortes.filter(c => form.archivos[c] || form.imagenes[c]).length} de {form.cortes.length} cortes con imagen. Elegí otro corte para editar su foto.</small>}
            </> : <p className="modal-vacio">Seleccioná un corte para cargar su imagen.</p>}
          </div>
        </fieldset>
      </Modal>}

      {eliminar && <Modal titulo={categoriaProducto(eliminar) === 'mix' ? 'Desactivar mezcla' : 'Desactivar producto'} size="chico" busy={cargando} onClose={cerrar} error={error} alert
        footer={<AccionesModal onClose={cerrar} busy={cargando} peligro texto="Desactivar" textoBusy="Desactivando…" onConfirm={confirmarEliminar}/>}>
        <p>¿Querés retirar <strong>{eliminar.nombre}</strong> del catálogo?</p>
        <p>Podrás volver a activarlo desde la opción Modificar.</p>
      </Modal>}
    </main>
  )
}
