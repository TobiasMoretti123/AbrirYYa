import IndicadorCarga from '../components/IndicadorCarga'
import { clavePresentacion, etiquetaPresentacion, clavesPresentaciones, presentacionesActivas } from '../utils/presentaciones'
import { useEffect, useRef, useState } from 'react'
import Modal, { AccionesModal } from '../components/Modal'
import { cargarCatalogo, moneda, resultado } from '../services/productoService'
import { supabase } from '../services/supabase'
import { REDONDEOS, filtrarProductos, cambiarSeleccion, crearPlanActualizacion } from '../utils/precios'

export default function ActualizarPrecios() {
  const [data, setData] = useState(null)
  const [ids, setIds] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('todos')
  const [soloSeleccionados, setSoloSeleccionados] = useState(false)
  const [peso, setPeso] = useState('gramos:500')
  const [tipo, setTipo] = useState('porcentaje')
  const [valor, setValor] = useState('10')
  const [redondeo, setRedondeo] = useState('100')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [requiereRecarga, setRequiereRecarga] = useState(false)
  const [confirmacion, setConfirmacion] = useState(null)
  const [errorModal, setErrorModal] = useState('')
  const operacion = useRef(false)
  const checkTodos = useRef(null)
  const tabla = useRef(null)

  useEffect(() => {
    let activo = true
    cargarCatalogo().then(c => { if (activo) setData(c) })
      .catch(() => { if (activo) setError('No pudimos cargar el catálogo. Volvé a intentarlo.') })
    return () => { activo = false }
  }, [])

  async function recargar() {
    const catalogo = await cargarCatalogo()
    setData(catalogo)
    const disponibles = new Set(presentacionesActivas(catalogo.precios).map(r => r.vegetal_id))
    setIds(a => a.filter(id => disponibles.has(id)))
    setRequiereRecarga(false)
  }

  async function actualizarVista() {
    if (operacion.current) return
    operacion.current = true
    setBusy(true); setError(''); setAviso('')
    try { await recargar() }
    catch { setRequiereRecarga(true); setError('No pudimos actualizar el catálogo. Intentá nuevamente.') }
    finally { operacion.current = false; setBusy(false) }
  }

  const productos = data?.vegetales ?? []
  const precios = presentacionesActivas(data?.precios ?? [])
  const pesos = clavesPresentaciones(precios)
  const pesoVisible = pesos.includes(peso) ? peso : (pesos[0] ?? '')
  const preciosPorProducto = new Map()
  for (const r of precios) {
    if (!preciosPorProducto.has(r.vegetal_id)) preciosPorProducto.set(r.vegetal_id, new Map())
    preciosPorProducto.get(r.vegetal_id).set(clavePresentacion(r), r)
  }
  const seleccion = new Set(ids)
  const visibles = filtrarProductos(productos, busqueda, categoria, soloSeleccionados, ids)
  const idsVisibles = visibles.filter(p => preciosPorProducto.has(p.id)).map(p => p.id)
  const cantidadVisibleSeleccionada = idsVisibles.filter(id => seleccion.has(id)).length
  const todosMarcados = idsVisibles.length > 0 && cantidadVisibleSeleccionada === idsVisibles.length
  const plan = crearPlanActualizacion(precios, ids, tipo, valor, redondeo)
  const nuevos = new Map(plan.filas.map(r => [r.id,r.nuevo]))
  const invalidos = new Set(plan.invalidas.map(r => r.vegetal_id))
  const ocultos = plan.productos.filter(id => !idsVisibles.includes(id)).length
  const bloquear = busy || requiereRecarga

  useEffect(() => {
    if (checkTodos.current) checkTodos.current.indeterminate = cantidadVisibleSeleccionada > 0 && !todosMarcados
  }, [cantidadVisibleSeleccionada, todosMarcados])
  useEffect(() => { if (tabla.current) tabla.current.scrollTop = 0 }, [busqueda, categoria, soloSeleccionados])

  function seleccionarCatalogo() {
    setIds(productos.filter(p => preciosPorProducto.has(p.id)).map(p => p.id))
  }
  function confirmar() {
    if (!plan.valido || bloquear || operacion.current) return
    setErrorModal('')
    setConfirmacion({
      parametros: plan.parametros, cantidad: plan.productos.length, precios: plan.filas.length,
      pesos: clavesPresentaciones(plan.filas),
      ocultos, tipo, valor: Number(valor), redondeo: Number(redondeo)
    })
  }
  function cerrar() {
    if (operacion.current) return
    setConfirmacion(null)
    setErrorModal('')
  }

  async function aplicar() {
    if (!confirmacion || operacion.current || requiereRecarga) return
    operacion.current = true
    setBusy(true); setErrorModal(''); setError(''); setAviso('')
    const actual = confirmacion
    try {
      await resultado(supabase.rpc('actualizar_precios', actual.parametros))
    } catch (err) {
      // Un fallo de red también puede ocurrir después de guardar. Exigir recarga
      // antes de reintentar evita aplicar accidentalmente otra suba.
      setRequiereRecarga(true)
      const conflicto = err?.message?.includes('Los precios cambiaron')
      const mensaje = conflicto
        ? 'Otro cambio modificó los precios. Recargá el catálogo para revisar la nueva vista previa.'
        : 'No pudimos confirmar si se guardaron los cambios. Recargá el catálogo y verificá los precios antes de volver a intentarlo.'
      setErrorModal(mensaje)
      setError(mensaje)
      if (!conflicto) setIds([])
      operacion.current = false; setBusy(false)
      return
    }
    // El RPC ya confirmó el guardado: no confundir un fallo de recarga con un
    // fallo de actualización ni permitir repetir la operación con datos viejos.
    setConfirmacion(null)
    setIds([])
    setSoloSeleccionados(false)
    setAviso(`Se actualizaron ${actual.precios} precios de ${actual.cantidad} producto(s).`)
    try { await recargar() }
    catch {
      setRequiereRecarga(true)
      setError('Los cambios fueron guardados, pero no pudimos recargar los precios. Recargá el catálogo para continuar.')
    } finally { operacion.current = false; setBusy(false) }
  }

  if (!data) return <main className="contenido gestion-productos">
    <h1>Actualizar precios</h1>
    {error ? <><p role="alert" className="error">{error}</p><button disabled={busy} onClick={actualizarVista}>Volver a intentar</button></> : <div className="ayy-carga-panel"><IndicadorCarga texto="Cargando precios…" /></div>}
  </main>

  return <main className="contenido gestion-productos comercial precios-pagina">
    <div className="precios-titulo">
      <h1>Actualizar precios</h1>
      <p>Aplicá una variación a los precios base de los productos y mezclas.</p>
    </div>
    <div className="precios-panel">
      <div className="precios-controles">
        <div className="precios-ajustes">
          <label>Tipo de actualización<select value={tipo} disabled={bloquear} onChange={e=>setTipo(e.target.value)}><option value="porcentaje">Porcentaje (%)</option><option value="importe">Importe ($)</option></select></label>
          <label>Variación ({tipo === 'porcentaje' ? '%' : '$'})<input type="number" step="any" value={valor} disabled={bloquear} onChange={e=>setValor(e.target.value)} /></label>
          <label>Redondeo al múltiplo de<select value={redondeo} disabled={bloquear} onChange={e=>setRedondeo(e.target.value)}>{REDONDEOS.map(n=><option key={n} value={n}>{moneda(n)}</option>)}</select></label>
        </div>
        <p className="precios-nota">Usá un valor negativo para disminuir precios. Se actualizan todas las presentaciones de cada producto seleccionado.</p>
        <div className="precios-filtros">
          <label className="precios-busqueda">Buscar producto<input type="search" placeholder="Ej.: zapallo, morrón…" value={busqueda} onChange={e=>setBusqueda(e.target.value)} disabled={busy}/></label>
          <label>Categoría<select value={categoria} disabled={busy} onChange={e=>setCategoria(e.target.value)}><option value="todos">Todas</option><option value="vegetal">Vegetales</option><option value="mix">Mezclas</option></select></label>
          <label>Presentación a visualizar<select value={pesoVisible} disabled={busy || !pesos.length} onChange={e=>setPeso(e.target.value)}>{!pesos.length && <option value="">Sin presentaciones</option>}{pesos.map(p=><option key={p} value={p}>{etiquetaPresentacion(p)}</option>)}</select></label>
        </div>
        <div className="precios-seleccion">
          <div className="precios-seleccion-botones">
            <button type="button" className="producto-editar" disabled={bloquear || !precios.length} onClick={seleccionarCatalogo}>Seleccionar todo el catálogo</button>
            <button type="button" className="producto-editar" disabled={busy || !ids.length} onClick={()=>setIds([])}>Limpiar selección</button>
          </div>
          <label className="precios-check"><input type="checkbox" checked={soloSeleccionados} disabled={busy} onChange={e=>setSoloSeleccionados(e.target.checked)}/> Solo seleccionados</label>
          <span className="precios-conteo">{visibles.length} de {productos.length} visibles</span>
        </div>
      </div>
      <div className="precios-tabla-scroll" ref={tabla} tabIndex={0} role="region" aria-label="Vista previa de precios">
        <table className="producto-tabla precios-tabla">
          <thead><tr>
            <th scope="col" className="precios-check-col"><input type="checkbox" ref={checkTodos} checked={todosMarcados} disabled={bloquear || !idsVisibles.length} aria-label="Seleccionar todos los productos visibles" title="Seleccionar todos los visibles" onChange={e=>{ const marcar = e.target.checked; setIds(a=>cambiarSeleccion(a,idsVisibles,marcar)) }}/></th>
            <th scope="col">Producto</th><th scope="col" className="precios-categoria-col">Tipo</th>
            <th scope="col" className="precios-numero">Precio actual</th><th scope="col" className="precios-numero">Nuevo precio</th>
          </tr></thead>
          <tbody>{visibles.map(p=>{
            const presentaciones = preciosPorProducto.get(p.id)
            const fila = presentaciones?.get(pesoVisible)
            const marcado = seleccion.has(p.id)
            const nuevo = fila && nuevos.get(fila.id)
            const invalido = marcado && invalidos.has(p.id)
            return <tr key={p.id} className={marcado?'precios-fila-marcada':''}>
              <td className="precios-check-col"><input type="checkbox" checked={marcado} disabled={bloquear || !presentaciones} aria-label={`Seleccionar ${p.nombre}`} onChange={e=>{ const marcar = e.target.checked; setIds(a=>cambiarSeleccion(a,[p.id],marcar)) }}/></td>
              <td><strong>{p.nombre}</strong><small className="precios-producto-detalle">{presentaciones?.size ?? 0} presentaciones{p.activo ? '' : ' · Inactivo'}</small>{invalido && <small className="precios-invalido">Revisar precios</small>}</td>
              <td className="precios-categoria-col">{p.categoria==='mix'?'Mezcla':'Vegetal'}</td>
              <td className="precios-numero">{fila ? moneda(fila.precio) : <span className="precios-sin-peso">Sin esta presentación</span>}</td>
              <td className="precios-numero">{fila && marcado ? nuevo !== null && nuevo > 0 && nuevo <= 99999999.99 ? <strong className={nuevo > Number(fila.precio)?'precios-sube':nuevo < Number(fila.precio)?'precios-baja':'precios-igual'}>{moneda(nuevo)}</strong> : <span className="precios-invalido">Inválido</span> : <span className="precios-sin-peso">—</span>}</td>
            </tr>
          })}{!visibles.length && <tr><td colSpan={5} className="precios-vacio">No encontramos productos con estos filtros.</td></tr>}</tbody>
        </table>
      </div>
      <div className="precios-pie">
        {error && <p className="precios-mensaje precios-invalido" role="alert">{error}</p>}
        {!error && plan.error && <p className="precios-mensaje precios-invalido" role="alert">{plan.error}</p>}
        {aviso && <p className="precios-mensaje precios-sube" role="status">{aviso}</p>}
        <div className="precios-pie-fila">
          <div className="precios-resumen" aria-live="polite">
            <strong>{plan.productos.length} producto(s) · {plan.filas.length} precios</strong>
            <small>{ocultos ? `${ocultos} seleccionado(s) fuera de los filtros. ` : ''}Incluye todas las presentaciones.</small>
          </div>
          <div className="precios-pie-acciones">
            <button className="producto-editar" type="button" disabled={busy} onClick={actualizarVista}>{busy&&!confirmacion?<IndicadorCarga compacto texto="Actualizando…"/>:'Recargar catálogo'}</button>
            <button type="button" disabled={bloquear || !plan.valido} onClick={confirmar}>Aplicar actualización</button>
          </div>
        </div>
      </div>
    </div>
    {confirmacion && <Modal titulo="Confirmar actualización de precios" size="chico" alert busy={busy} onClose={cerrar} error={errorModal}
      footer={<AccionesModal busy={busy} onClose={cerrar} texto="Confirmar actualización" disabled={requiereRecarga} onConfirm={aplicar}/>}>
      <p>Vas a modificar <strong>{confirmacion.precios} precios de {confirmacion.cantidad} producto(s)</strong>, incluidos los que no se ven en los filtros.</p>
      <dl className="precios-confirmacion">
        <div><dt>Variación</dt><dd>{confirmacion.valor > 0 ? '+' : ''}{confirmacion.tipo==='porcentaje'?`${confirmacion.valor}%`:moneda(confirmacion.valor)}</dd></div>
        <div><dt>Redondeo</dt><dd>{moneda(confirmacion.redondeo)}</dd></div>
        <div><dt>Presentaciones incluidas</dt><dd>{confirmacion.pesos.map(etiquetaPresentacion).join(', ')}</dd></div>
        {confirmacion.ocultos > 0 && <div><dt>Productos fuera de los filtros</dt><dd>{confirmacion.ocultos}</dd></div>}
      </dl>
      <p>Los precios base se guardarán para todas esas presentaciones. Las ofertas conservarán sus porcentajes.</p>
    </Modal>}
  </main>
}
