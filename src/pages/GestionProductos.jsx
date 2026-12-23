import Modal, { AccionesModal } from '../components/Modal'
import ImagenModal from '../components/ImagenModal'

import { useEffect, useState } from 'react'
import {
  cargarCatalogo,
  guardarProductoCompleto,
  desactivarProducto,
  subirImagen,
  moneda
} from '../services/productoService'

import { mensajeError } from '../utils/mensajesError'

const PESOS = [100, 250, 500, 1000]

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

function formularioVacio() {
  return {
    id: null,
    nombre: '',
    activo: true,
    cortes: [],
    precios: {
      100: '',
      250: '',
      500: '',
      1000: ''
    },
    imagenes: {},
    archivos: {}
  }
}

export default function GestionProductos() {

  const [data, setData] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [form, setForm] = useState(null)
  const [eliminar, setEliminar] = useState(null)
  const [imagenCorte, setImagenCorte] = useState('')

  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  async function cargar() {
    const resultado = await cargarCatalogo()
    setData(resultado)
  }

  useEffect(() => {
    cargar().catch(err =>
      setError(mensajeError(err, 'productos'))
    )
  }, [])

  function cambiar(campo, valor) {
    setForm(actual => ({
      ...actual,
      [campo]: valor
    }))
    setError('')
  }

  function nuevoProducto() {
    setError('')
    setMensaje('')
    setEliminar(null)
    setImagenCorte('')
    setForm(formularioVacio())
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
    const cortes = cortesDisponibles(vegetal.id)

    const todosLosCortes = data.cortes.filter(
      c => c.vegetal_id === vegetal.id
    )

    const precios = data.precios.filter(
      p => p.vegetal_id === vegetal.id
    )

    setError('')
    setMensaje('')
    setEliminar(null)

    setImagenCorte(cortes[0]?.corte ?? '')
    setForm({
      ...formularioVacio(),
      id: vegetal.id,
      nombre: vegetal.nombre,
      activo: vegetal.activo,
      cortes: cortes.map(c => c.corte),

      precios: Object.fromEntries(
        PESOS.map(peso => [
          peso,
          precios.find(p => p.peso === peso)?.precio ?? ''
        ])
      ),

      imagenes: Object.fromEntries(
        todosLosCortes.map(c => [
          c.corte,
          c.imagen
        ])
      )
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

  function cambiarPrecio(peso, valor) {
    setForm(actual => ({
      ...actual,
      precios: {
        ...actual.precios,
        [peso]: valor
      }
    }))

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

    if (!form.cortes.length) {
      return setError(
        'Seleccioná al menos un tipo de corte.'
      )
    }

    if (PESOS.some(peso => {
      const precio = Number(form.precios[peso])
      return !Number.isFinite(precio) || precio <= 0
    })) {
      return setError(
        'Completá todos los precios con valores mayores a cero.'
      )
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

      await guardarProductoCompleto({
        id: form.id,
        nombre: form.nombre,
        activo: form.activo,
        cortes,
        precios: PESOS.map(peso => ({
          peso,
          precio: Number(form.precios[peso])
        }))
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

  const vegetales = (data?.vegetales || []).filter(v => v.categoria !== "mix").filter(v =>
    v.nombre.toLowerCase().includes(
      busqueda.trim().toLowerCase()
    )
  )

  return (
    <main className="contenido gestion-productos">

      <h1>Gestión de productos</h1>

      <p>
        Administrá los vegetales disponibles en tu tienda.
      </p>

      {error && !form && !eliminar && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {mensaje && (
        <p className="producto-exito" role="status">
          {mensaje}
        </p>
      )}

      <div className="producto-toolbar">

        <input
          type="search"
          placeholder="Buscar producto..."
          aria-label="Buscar producto"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />

        <button
          type="button"
          onClick={nuevoProducto}
          disabled={cargando || !data}
        >
          + Nuevo producto
        </button>

      </div>

      {!data ? (
        <p>
          {error
            ? 'No pudimos cargar los productos.'
            : 'Cargando productos...'}
        </p>
      ) : (
        <div className="producto-tabla-contenedor">
          <table className="producto-tabla">

            <thead>
              <tr>
                <th>Producto</th>
                <th>Cortes disponibles</th>
                <th>Precio desde</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>

              {vegetales.map(vegetal => {

                const cortes = cortesDisponibles(
                  vegetal.id
                )

                const precios = data.precios.filter(
                  p => p.vegetal_id === vegetal.id
                )

                return (
                  <tr key={vegetal.id}>

                    <td>
                      <strong>{vegetal.nombre}</strong>
                    </td>

                    <td>{cortes.length}</td>

                    <td>
                      {precios.length
                        ? moneda(Math.min(
                            ...precios.map(p =>
                              Number(p.precio)
                            )
                          ))
                        : 'Sin precio'}
                    </td>

                    <td>
                      <span className={
                        vegetal.activo
                          ? 'producto-activo'
                          : 'producto-inactivo'
                      }>
                        {vegetal.activo
                          ? 'Activo'
                          : 'Inactivo'}
                      </span>
                    </td>

                    <td>
                      <div className="producto-acciones">

                        <button
                          type="button"
                          className="producto-editar"
                          disabled={cargando}
                          onClick={() =>
                            editarProducto(vegetal)
                          }
                        >
                          Modificar
                        </button>

                        <button
                          type="button"
                          className="producto-eliminar"
                          disabled={
                            cargando || !vegetal.activo
                          }
                          onClick={() => {
                            setForm(null)
                            setEliminar(vegetal)
                            setError('')
                            setMensaje('')
                          }}
                        >
                          Eliminar
                        </button>

                      </div>
                    </td>

                  </tr>
                )
              })}

              {!vegetales.length && (
                <tr>
                  <td colSpan={5}>
                    No encontramos productos.
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>
      )}

      {form && <Modal titulo={form.id ? 'Modificar producto' : 'Nuevo producto'}
        size="producto" busy={cargando} onClose={cerrar} onSubmit={handleGuardar} noValidate
        error={error} footer={<AccionesModal onClose={cerrar} busy={cargando} texto="Guardar producto"/>}>
        <fieldset disabled={cargando} className="modal-producto-grid">
          <div className="modal-columna">
            <label>Nombre del vegetal<input id="producto-nombre" value={form.nombre} maxLength={80} placeholder="Ejemplo: Cebolla" onChange={e => cambiar('nombre', e.target.value)}/></label>
            <div className="modal-bloque">
              <h3>Cortes disponibles <small>{form.cortes.length} seleccionados</small></h3>
              <div className="modal-cortes-grid">
                {[...new Set([...CORTES, ...form.cortes, ...Object.keys(form.imagenes)])].map(corte => (
                  <label className="modal-check" key={corte}><input type="checkbox" checked={form.cortes.includes(corte)} onChange={() => cambiarCorte(corte)}/>{corte}</label>
                ))}
              </div>
            </div>
            <div className="modal-bloque">
              <h3>Precios por peso</h3>
              <div className="modal-pesos-grid">
                {PESOS.map(peso => <label key={peso}>{peso === 1000 ? '1 kg' : `${peso} g`}
                  <input type="number" min="0.01" step="0.01" placeholder="$" value={form.precios[peso]} onChange={e => cambiarPrecio(peso, e.target.value)}/>
                </label>)}
              </div>
              <small>Los mismos precios se aplican a todos los cortes.</small>
            </div>
            <label className="modal-check"><input type="checkbox" checked={form.activo} onChange={e => cambiar('activo', e.target.checked)}/> Disponible para la venta</label>
          </div>
          <div className="modal-columna modal-columna-imagen">
            <h3>Imágenes por corte</h3>
            {corteImagen ? <>
              <label>Corte
                <select value={corteImagen} onChange={e => setImagenCorte(e.target.value)}>
                  {form.cortes.map(corte => <option key={corte} value={corte}>{corte}{form.archivos[corte] || form.imagenes[corte] ? ' · con imagen' : ''}</option>)}
                </select>
              </label>
              <ImagenModal key={corteImagen} archivo={form.archivos[corteImagen]} ruta={form.imagenes[corteImagen]} alt={corteImagen}
                onFile={archivo => seleccionarImagen(corteImagen, archivo)}
                onRemove={() => setForm(a => ({...a, imagenes:{...a.imagenes,[corteImagen]:null}, archivos:{...a.archivos,[corteImagen]:null}}))}/>
              <small>{form.cortes.filter(c => form.archivos[c] || form.imagenes[c]).length} de {form.cortes.length} cortes con imagen. Elegí otro corte para editar su foto.</small>
            </> : <p className="modal-vacio">Seleccioná un corte para cargar su imagen.</p>}
          </div>
        </fieldset>
      </Modal>}

      {eliminar && <Modal titulo="Eliminar producto" size="chico" busy={cargando} onClose={cerrar} error={error} alert
        footer={<AccionesModal onClose={cerrar} busy={cargando} peligro texto="Eliminar" textoBusy="Eliminando…" onConfirm={confirmarEliminar}/>}>
        <p>¿Querés retirar <strong>{eliminar.nombre}</strong> del catálogo?</p>
        <p>Podrás volver a activarlo desde la opción Modificar.</p>
      </Modal>}
    </main>
  )
}
