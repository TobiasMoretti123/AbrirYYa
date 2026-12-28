import IndicadorCarga from '../components/IndicadorCarga'
import { clavePresentacion, etiquetaPresentacion, clavesPresentaciones, compararPresentaciones } from '../utils/presentaciones'
import ActualizarPrecios from './ActualizarPrecios'
import Modal, { AccionesModal } from '../components/Modal'
import GestionProductos from './GestionProductos'
import PanelListado from '../components/PanelListado'
import { filtrarOfertasAdmin } from '../utils/listadosAdmin'
import { useEffect, useState } from 'react'
import { cargarCatalogo, moneda, resultado } from '../services/productoService'
import { supabase } from '../services/supabase'


export default function GestionComercial({ modo }) {
  if (modo === 'precios') return <ActualizarPrecios />
  if (modo === 'mix') return <GestionProductos />
  return <GestionOfertas />
}

function GestionOfertas() {
  const [data, D] = useState(null), [error, E] = useState(''), [aviso, A] = useState(''), [busy, B] = useState(false)
  const [pid, P] = useState(''), [pesoOferta, PO] = useState(''), [descuento, S] = useState('10')
  const [oferta, setOferta] = useState(null), [confirmacion, setConfirmacion] = useState(null)
  const [busqueda, setBusqueda] = useState(''), [estado, setEstado] = useState('todos'), [pesoFiltro, setPesoFiltro] = useState('todos')

  const [intentoCarga, setIntentoCarga] = useState(0)
  async function cargar() { D(await cargarCatalogo()) }
  useEffect(() => {
    let activo = true
    E('')
    cargarCatalogo().then(catalogo=>{if(activo)D(catalogo)})
      .catch(e=>{if(activo){console.error(e);E('No pudimos cargar el catálogo.')}})
    return ()=>{activo=false}
  }, [intentoCarga])
  async function ejecutar(fn, despues) {
    if (busy) return
    B(true); E(''); A('')
    try {
      await fn()
      despues?.()
      await cargar()
      A('Cambios guardados correctamente.')
    } catch (e) {
      console.error(e)
      E('No pudimos guardar los cambios. Revisá los datos y actualizá la página si los precios cambiaron.')
    } finally { B(false) }
  }
  function cerrar() {
    if (busy) return
    setOferta(null); setConfirmacion(null); E('')
  }
  function abrirOferta(o = null) {
    E(''); A('')
    P(o?.vegetalId ?? ''); PO(o?.presentacion ?? ''); S(o ? String(o.descuento) : '10')
    setOferta(o ? { grupo: o } : {})
  }
  function pedirConfirmacion(titulo, texto, accion, ejecutarAccion, peligro = false) {
    E(''); A('')
    setConfirmacion({titulo, texto, accion, ejecutarAccion, peligro})
  }

  if (!data) return <main className="contenido">{error ? <><p role="alert" className="error">{error}</p><button type="button" onClick={()=>{E('');setIntentoCarga(n=>n+1)}}>Reintentar</button></> : <div className="ayy-carga-panel"><IndicadorCarga texto="Cargando ofertas…" /></div>}</main>
  const variantes = data.productos.filter(p => p.activo).map(p => ({
    p, v:data.vegetales.find(v => v.id === p.vegetal_id), c:data.cortes.find(c => c.id === p.corte_id), r:data.precios.find(r => r.id === p.precio_id)
  })).filter(x => x.v && x.c && x.r && x.r.activo!==false)
  const elegibles = variantes.filter(x => x.v.activo)
  const opciones = data.vegetales.filter(v => elegibles.some(x => x.v.id === v.id))
  const pesosOferta = clavesPresentaciones(elegibles.filter(x=>x.v.id===pid).map(x=>x.r))
  const seleccion = elegibles.filter(x=>x.v.id===pid&&clavePresentacion(x.r)===pesoOferta)
  const grupos = Object.values(data.ofertas.reduce((acc,o)=>{
    const p=data.productos.find(p=>p.id===o.producto_id)
    const r=data.precios.find(r=>r.id===p?.precio_id)
    const v=data.vegetales.find(v=>v.id===p?.vegetal_id)
    const k=JSON.stringify([v?.id,clavePresentacion(r),o.descuento,o.activo,Boolean(p?.activo && r?.activo!==false)])
    ;(acc[k]??={vegetalId:v?.id,nombre:v?.nombre||'Producto no disponible',presentacion:clavePresentacion(r),descuento:o.descuento,activo:o.activo,disponible:Boolean(p?.activo && r?.activo!==false),precio:r?.precio,ids:[]}).ids.push(o.id)
    return acc
  },{}))

  function guardarOferta(e) {
    e.preventDefault()
    if (busy || (!oferta.grupo && !seleccion.length)) return
    const porcentaje = Number(descuento)
    if (!Number.isFinite(porcentaje) || porcentaje <= 0 || porcentaje > 99.99) return E('Ingresá un descuento entre 0,01 y 99,99 %.')
    ejecutar(() => oferta.grupo
      ? resultado(supabase.from('ofertas').update({descuento: porcentaje}).in('id', oferta.grupo.ids))
      : resultado(supabase.from('ofertas').upsert(seleccion.map(x=>({producto_id:x.p.id,descuento:porcentaje,activo:true})),{onConflict:'producto_id'})),
      () => setOferta(null))
  }

  const preview = oferta?.grupo ? oferta.grupo.precio : seleccion[0]?.r.precio
  const modalAbierto = !!(oferta || confirmacion)
  const filtradas = filtrarOfertasAdmin(grupos,busqueda,estado,pesoFiltro)
  const pesosFiltro = [...new Set(grupos.map(o=>o.presentacion).filter(Boolean))].sort(compararPresentaciones)
  const activas = grupos.filter(o=>o.activo).length

  return <main className="contenido gestion-productos comercial admin-listado-pagina">
    <div className="admin-listado-titulo">
      <div><h1>Gestionar ofertas</h1><p>Descuentos por producto y presentación.</p></div>
      <button type="button" disabled={busy} onClick={()=>abrirOferta()}>{busy&&!modalAbierto?<IndicadorCarga compacto texto="Actualizando…"/>:'+ Nueva oferta'}</button>
    </div>
    {error && !modalAbierto && <p className="error admin-listado-aviso" role="alert">{error}</p>}
    {aviso && <p className="producto-exito admin-listado-aviso" role="status">{aviso}</p>}

    <PanelListado etiqueta="Listado de ofertas" reiniciar={JSON.stringify([busqueda,estado,pesoFiltro])}
      controles={<>
        <label className="admin-listado-busqueda">Buscar oferta<input type="search" placeholder="Nombre del vegetal o mezcla…" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label>
        <label>Estado<select value={estado} onChange={e=>setEstado(e.target.value)}><option value="todos">Todas</option><option value="activa">Activas</option><option value="inactiva">Inactivas</option></select></label>
        <label>Presentación<select value={pesoFiltro} onChange={e=>setPesoFiltro(e.target.value)}><option value="todos">Todos</option>{pesosFiltro.map(p=><option key={p} value={p}>{etiquetaPresentacion(p)}</option>)}{pesoFiltro!=='todos'&&!pesosFiltro.some(p=>String(p)===pesoFiltro)&&<option value={pesoFiltro}>{etiquetaPresentacion(pesoFiltro)}</option>}</select></label>
      </>}
      resumen={<><strong>{filtradas.length} de {grupos.length} ofertas</strong><span>{activas} activas · {grupos.length-activas} inactivas</span></>}>
      <table className="producto-tabla admin-listado-tabla admin-ofertas-tabla">
        <thead><tr><th scope="col">Producto</th><th scope="col">Presentación</th><th scope="col">Descuento</th><th scope="col">Precios base / oferta</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
        <tbody>{filtradas.map(o=><tr key={o.ids[0]}>
          <td><strong>{o.nombre}</strong></td><td>{etiquetaPresentacion(o.presentacion)}</td><td>{o.descuento}%</td><td className="admin-precio">{o.precio!=null?<><small>Base: {moneda(o.precio)}</small><strong>{moneda(Number(o.precio)*(1-Number(o.descuento)/100))}</strong></>:'—'}</td><td><span className={o.activo?'producto-activo':'producto-inactivo'}>{!o.disponible?'Presentación retirada':o.activo?'Activa':'Inactiva'}</span></td>
          <td><div className="producto-acciones">
            <button className="producto-editar" disabled={busy} onClick={()=>abrirOferta(o)}>Modificar</button>
            <button className={o.activo?'producto-eliminar':'producto-editar'} disabled={busy || (!o.disponible && !o.activo)} onClick={()=>pedirConfirmacion(o.activo?'Desactivar oferta':'Activar oferta', `¿${o.activo?'Desactivar':'Activar'} la oferta de ${o.nombre} (${etiquetaPresentacion(o.presentacion)})?`,o.activo?'Desactivar':'Activar',()=>resultado(supabase.from('ofertas').update({activo:!o.activo}).in('id',o.ids)),o.activo)}>{o.activo?'Desactivar':'Activar'}</button>
          </div></td>
        </tr>)}{!filtradas.length&&<tr><td colSpan={6}>No hay ofertas para mostrar.</td></tr>}</tbody>
      </table>
    </PanelListado>
      {oferta && <Modal titulo={oferta.grupo?'Modificar oferta':'Nueva oferta'} onClose={cerrar} busy={busy} onSubmit={guardarOferta} error={error}
        footer={<AccionesModal onClose={cerrar} busy={busy} texto="Guardar oferta" disabled={!oferta.grupo&&!seleccion.length}/>}>
        <fieldset disabled={busy} className="modal-columna">
          {oferta.grupo ? <div className="modal-resumen"><strong>{oferta.grupo.nombre}</strong><span>{etiquetaPresentacion(oferta.grupo.presentacion)} · {oferta.grupo.activo?'Activa':'Inactiva'}</span></div> :
          <div className="modal-dos-columnas">
            <label>Producto o mezcla<select required value={pid} onChange={e=>{P(e.target.value);PO('')}}><option value="">Elegí un producto</option>{opciones.map(v=><option key={v.id} value={v.id}>{v.nombre}</option>)}</select></label>
            <label>Presentación<select required disabled={!pid} value={pesoOferta} onChange={e=>PO(e.target.value)}><option value="">Elegí una presentación</option>{pesosOferta.map(p=><option key={p} value={p}>{etiquetaPresentacion(p)}</option>)}</select></label>
          </div>}
          <label>Descuento (%)<input type="number" min="0.01" max="99.99" step="0.01" required value={descuento} onChange={e=>S(e.target.value)}/></label>
          {preview!=null && <div className="oferta-preview"><span>Precio original: {moneda(preview)}</span><strong>Precio en oferta: {moneda(Number(preview)*(1-Number(descuento)/100))}</strong><small>Se aplicará a {oferta.grupo?.ids.length ?? seleccion.length} presentación(es).</small></div>}
        </fieldset>
      </Modal>}

    {confirmacion && <Modal titulo={confirmacion.titulo} onClose={cerrar} size="chico" busy={busy} error={error} alert
      footer={<AccionesModal onClose={cerrar} busy={busy} peligro={confirmacion.peligro} texto={confirmacion.accion} onConfirm={()=>ejecutar(confirmacion.ejecutarAccion,()=>setConfirmacion(null))}/>}>
      <p>{confirmacion.texto}</p>
    </Modal>}
  </main>
}
