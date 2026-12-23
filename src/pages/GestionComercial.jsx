import ActualizarPrecios from './ActualizarPrecios'
import Modal, { AccionesModal } from '../components/Modal'
import GestionProductos from './GestionProductos'
import { useEffect, useState } from 'react'
import { cargarCatalogo, moneda, resultado } from '../services/productoService'
import { supabase } from '../services/supabase'

const etiquetaPeso = p => p === 1000 ? '1 kg' : `${p} g`

export default function GestionComercial({ modo }) {
  if (modo === 'precios') return <ActualizarPrecios />
  if (modo === 'mix') return <GestionProductos />
  return <GestionOfertas />
}

function GestionOfertas() {
  const [data, D] = useState(null), [error, E] = useState(''), [aviso, A] = useState(''), [busy, B] = useState(false)
  const [pid, P] = useState(''), [pesoOferta, PO] = useState(''), [descuento, S] = useState('10')
  const [oferta, setOferta] = useState(null), [confirmacion, setConfirmacion] = useState(null)

  async function cargar() { D(await cargarCatalogo()) }
  useEffect(() => { cargar().catch(e => { console.error(e); E('No pudimos cargar el catálogo.') }) }, [])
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
    P(o?.vegetalId ?? ''); PO(o?.peso != null ? String(o.peso) : ''); S(o ? String(o.descuento) : '10')
    setOferta(o ? { grupo: o } : {})
  }
  function pedirConfirmacion(titulo, texto, accion, ejecutarAccion, peligro = false) {
    E(''); A('')
    setConfirmacion({titulo, texto, accion, ejecutarAccion, peligro})
  }

  if (!data) return <main className="contenido">{error || 'Cargando...'}</main>
  const variantes = data.productos.filter(p => p.activo).map(p => ({
    p, v:data.vegetales.find(v => v.id === p.vegetal_id), c:data.cortes.find(c => c.id === p.corte_id), r:data.precios.find(r => r.id === p.precio_id)
  })).filter(x => x.v && x.c && x.r)
  const elegibles = variantes.filter(x => x.v.activo)
  const opciones = data.vegetales.filter(v => elegibles.some(x => x.v.id === v.id))
  const pesosOferta = [...new Set(elegibles.filter(x=>x.v.id===pid).map(x=>x.r.peso))].sort((a,b)=>a-b)
  const seleccion = elegibles.filter(x=>x.v.id===pid&&String(x.r.peso)===pesoOferta)
  const grupos = Object.values(data.ofertas.reduce((acc,o)=>{
    const p=data.productos.find(p=>p.id===o.producto_id)
    const r=data.precios.find(r=>r.id===p?.precio_id)
    const v=data.vegetales.find(v=>v.id===p?.vegetal_id)
    const k=JSON.stringify([v?.id,r?.peso,o.descuento,o.activo])
    ;(acc[k]??={vegetalId:v?.id,nombre:v?.nombre||'Producto no disponible',peso:r?.peso,descuento:o.descuento,activo:o.activo,precio:r?.precio,ids:[]}).ids.push(o.id)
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

  return <main className="contenido gestion-productos comercial">
    <div className="abm-encabezado">
      <h1>Gestionar ofertas</h1>
      <button type="button" disabled={busy} onClick={()=>abrirOferta()}>+ Nueva oferta</button>
    </div>
    {error && !modalAbierto && <p className="error" role="alert">{error}</p>}
    {aviso && <p role="status">{aviso}</p>}

      <p>Creá descuentos por producto y peso.</p>
      <div className="producto-tabla-contenedor"><table className="producto-tabla">
        <thead><tr><th>Producto</th><th>Peso</th><th>Descuento</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>{grupos.map(o=><tr key={o.ids[0]}>
          <td>{o.nombre}</td><td>{etiquetaPeso(o.peso)}</td><td>{o.descuento}%</td><td><span className={o.activo?'producto-activo':'producto-inactivo'}>{o.activo?'Activa':'Inactiva'}</span></td>
          <td><div className="producto-acciones">
            <button className="producto-editar" disabled={busy} onClick={()=>abrirOferta(o)}>Modificar</button>
            <button className={o.activo?'producto-eliminar':'producto-editar'} disabled={busy} onClick={()=>pedirConfirmacion(o.activo?'Desactivar oferta':'Activar oferta', `¿${o.activo?'Desactivar':'Activar'} la oferta de ${o.nombre} (${etiquetaPeso(o.peso)})?`,o.activo?'Desactivar':'Activar',()=>resultado(supabase.from('ofertas').update({activo:!o.activo}).in('id',o.ids)),o.activo)}>{o.activo?'Desactivar':'Activar'}</button>
          </div></td>
        </tr>)}{!grupos.length&&<tr><td colSpan={5}>No hay ofertas registradas.</td></tr>}</tbody>
      </table></div>
      {oferta && <Modal titulo={oferta.grupo?'Modificar oferta':'Nueva oferta'} onClose={cerrar} busy={busy} onSubmit={guardarOferta} error={error}
        footer={<AccionesModal onClose={cerrar} busy={busy} texto="Guardar oferta" disabled={!oferta.grupo&&!seleccion.length}/>}>
        <fieldset disabled={busy} className="modal-columna">
          {oferta.grupo ? <div className="modal-resumen"><strong>{oferta.grupo.nombre}</strong><span>{etiquetaPeso(oferta.grupo.peso)} · {oferta.grupo.activo?'Activa':'Inactiva'}</span></div> :
          <div className="modal-dos-columnas">
            <label>Producto o mix<select required value={pid} onChange={e=>{P(e.target.value);PO('')}}><option value="">Elegí un producto</option>{opciones.map(v=><option key={v.id} value={v.id}>{v.nombre}</option>)}</select></label>
            <label>Peso<select required disabled={!pid} value={pesoOferta} onChange={e=>PO(e.target.value)}><option value="">Elegí un peso</option>{pesosOferta.map(p=><option key={p} value={p}>{etiquetaPeso(p)}</option>)}</select></label>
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
