import VistaImagen from '../components/VistaImagen'

import { useEffect, useState } from 'react'
import {
  cargarCatalogo,
  guardarProductoCompleto,
  desactivarProducto,
  subirImagen,
  imagenUrl,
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

      {error && (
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

      {form && (
        <div className="producto-modal-fondo">

          <form
            className="producto-modal"
            onSubmit={handleGuardar}
            noValidate
          >

            <h2>
              {form.id
                ? 'Modificar producto'
                : 'Nuevo producto'}
            </h2>

            <fieldset disabled={cargando}>

              <label htmlFor="producto-nombre">
                Nombre del vegetal
              </label>

              <input
                id="producto-nombre"
                value={form.nombre}
                maxLength={80}
                placeholder="Ejemplo: Cebolla"
                onChange={e =>
                  cambiar('nombre', e.target.value)
                }
              />

              <hr />

              <h3>Cortes disponibles</h3>

              <p className="producto-ayuda">
                Seleccioná los cortes que ofrecés.
              </p>

              <div className="producto-cortes-grid">

                {[...new Set([
                  ...CORTES,
                  ...form.cortes,
                  ...Object.keys(form.imagenes)
                ])].map(corte => (

                  <label
                    className="producto-checkbox"
                    key={corte}
                  >
                    <input
                      type="checkbox"
                      checked={form.cortes.includes(corte)}
                      onChange={() => cambiarCorte(corte)}
                    />

                    {corte}
                  </label>

                ))}

              </div>

              <hr />

              <h3>Precios por peso</h3>

              <p className="producto-ayuda">
                Los precios se aplican a todos los cortes.
              </p>

              <div className="producto-precios-grid">

                {PESOS.map(peso => (

                  <label key={peso}>

                    {peso === 1000
                      ? '1 kilogramo'
                      : `${peso} gramos`}

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Precio en pesos"
                      value={form.precios[peso]}
                      onChange={e =>
                        cambiarPrecio(peso, e.target.value)
                      }
                    />

                  </label>

                ))}

              </div>

              <hr />

              <h3>Imágenes por corte</h3>

              {!form.cortes.length && (
                <p className="producto-ayuda">
                  Seleccioná un corte para cargar su imagen.
                </p>
              )}

              {form.cortes.map(corte => (

                <div
                  className="producto-imagen-fila"
                  key={corte}
                >

                  <VistaImagen archivo={form.archivos[corte]} ruta={form.imagenes[corte]} alt={corte} />

                  <div className="producto-imagen-datos">

                    <strong>{corte}</strong>
                    {(form.archivos[corte] || form.imagenes[corte]) && <button type="button" className="producto-eliminar" disabled={cargando} onClick={() => setForm(a => ({...a, imagenes:{...a.imagenes,[corte]:null}, archivos:{...a.archivos,[corte]:null}}))}>Quitar imagen</button>}

                    <input
                      type="file"
                      aria-label={`Imagen de ${corte}`}
                      accept="image/jpeg,image/png,image/webp"
                      onChange={e =>
                        seleccionarImagen(
                          corte,
                          e.target.files[0]
                        )
                      }
                    />

                    {form.archivos[corte] && (
                      <small>
                        Nueva imagen seleccionada:
                        {' '}
                        {form.archivos[corte].name}
                      </small>
                    )}

                  </div>

                </div>

              ))}

              <hr />

              <label className="producto-checkbox">

                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={e =>
                    cambiar('activo', e.target.checked)
                  }
                />

                Disponible para la venta

              </label>

              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}

              <div className="producto-modal-acciones">

                <button
                  type="button"
                  className="producto-cancelar"
                  onClick={() => {
                    setForm(null)
                    setError('')
                  }}
                >
                  Cancelar
                </button>

                <button type="submit">
                  Guardar producto
                </button>

              </div>

            </fieldset>

            {cargando && (
              <p role="status">
                Guardando producto...
              </p>
            )}

          </form>

        </div>
      )}

      {eliminar && (
        <div className="producto-modal-fondo">

          <div className="producto-modal producto-modal-chico">

            <h2>Eliminar producto</h2>

            <p>
              ¿Querés retirar <strong>{eliminar.nombre}</strong>
              {' '}del catálogo?
            </p>

            <p className="producto-ayuda">
              Podrás volver a activarlo desde la opción Modificar.
            </p>

            {error && (
              <p className="error" role="alert">{error}</p>
            )}

            <div className="producto-modal-acciones">

              <button
                className="producto-cancelar"
                disabled={cargando}
                onClick={() => setEliminar(null)}
              >
                Cancelar
              </button>

              <button
                className="producto-eliminar"
                disabled={cargando}
                onClick={confirmarEliminar}
              >
                {cargando ? 'Eliminando...' : 'Eliminar'}
              </button>

            </div>

          </div>

        </div>
      )}

    </main>
  )
}
