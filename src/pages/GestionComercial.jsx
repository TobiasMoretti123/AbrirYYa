import Modal, { AccionesModal } from '../components/Modal'
import ImagenModal from '../components/ImagenModal'
import { useEffect, useState } from 'react'
import { cargarCatalogo, guardar, subirImagen, moneda, resultado } from '../services/productoService'
import { supabase } from '../services/supabase'

const pesos = [250, 500, 1000]
const vacio = { nombre: '', ingredientes: '', activo: true, precios: ['', '', ''], imagen: null }
const etiquetaPeso = p => p === 1000 ? '1 kg' : `${p} g`

export default function GestionComercial({ modo }) {
  const [data, D] = useState(null), [error, E] = useState(''), [aviso, A] = useState(''), [busy, B] = useState(false)
  const [form, F] = useState(null), [ids, I] = useState([]), [tipo, T] = useState('porcentaje'), [valor, V] = useState('10'), [red, R] = useState('100')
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
    F(null); setOferta(null); setConfirmacion(null); E('')
  }
  function abrirMix(v) {
    E(''); A('')
    F(v ? {...v, precios: pesos.map(p => data.precios.find(r => r.vegetal_id === v.id && r.peso === p)?.precio ?? ''), imagen: data.cortes.find(c => c.vegetal_id === v.id)?.imagen} : {...vacio})
  }
  function modificarMix(campo, valor) { F(a => ({...a, [campo]: valor})); E('') }
  function archivoMix(archivo) {
    if (!['image/jpeg','image/png','image/webp'].includes(archivo.type) || archivo.size > 5242880) {
      E('Elegí una imagen JPG, PNG o WebP de hasta 5 MB.')
      return
    }
    modificarMix('archivo', archivo)
  }
  function guardarMix(e) {
    e.preventDefault()
    if (busy) return
    if (form.nombre.trim().length < 2 || !form.ingredientes.trim()) return E('Completá el nombre y los ingredientes.')
    ejecutar(async () => {
      const imagen = form.archivo ? await subirImagen(form.archivo) : form.imagen
      await resultado(supabase.rpc('guardar_mix', {
        p_id: form.id || null, p_nombre: form.nombre, p_activo: form.activo, p_ingredientes: form.ingredientes,
        p_cortes: [{corte:'Mix', imagen}], p_precios: pesos.map((peso, i) => ({peso, precio:Number(form.precios[i])}))
      }))
    }, () => F(null))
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
  const mixes = data.vegetales.filter(v => v.categoria === 'mix')
  const variantes = data.productos.filter(p => p.activo).map(p => ({
    p, v:data.vegetales.find(v => v.id === p.vegetal_id), c:data.cortes.find(c => c.id === p.corte_id), r:data.precios.find(r => r.id === p.precio_id)
  })).filter(x => x.v && x.c && x.r)
  const filas = data.precios.filter(r => ids.includes(r.vegetal_id))
  const nuevo = p => Math.round((Number(p)*(1+(tipo==='porcentaje'?Number(valor)/100:0))+(tipo==='importe'?Number(valor):0))/Number(red))*Number(red)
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
  const modalAbierto = !!(form || oferta || confirmacion)

  return <main className="contenido gestion-productos comercial">
    <div className="abm-encabezado">
      <h1>{modo==='mix'?'Gestionar mixes':modo==='ofertas'?'Gestionar ofertas':'Actualizar precios'}</h1>
      {modo==='mix' && <button type="button" disabled={busy} onClick={()=>abrirMix()}>+ Nuevo mix</button>}
      {modo==='ofertas' && <button type="button" disabled={busy} onClick={()=>abrirOferta()}>+ Nueva oferta</button>}
    </div>
    {error && !modalAbierto && <p className="error" role="alert">{error}</p>}
    {aviso && <p role="status">{aviso}</p>}

    {modo==='mix' ? <>
      <div className="producto-tabla-contenedor"><table className="producto-tabla">
        <thead><tr><th>Mix</th><th>Ingredientes</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>{mixes.map(v=><tr key={v.id}>
          <td>{v.nombre}</td><td>{v.ingredientes}</td><td><span className={v.activo?'producto-activo':'producto-inactivo'}>{v.activo?'Activo':'Inactivo'}</span></td>
          <td><div className="producto-acciones">
            <button className="producto-editar" disabled={busy} onClick={()=>abrirMix(v)}>Modificar</button>
            <button className="producto-eliminar" disabled={busy||!v.activo} onClick={()=>pedirConfirmacion('Desactivar mix', `¿Retirar ${v.nombre} del catálogo? Podrás volver a activarlo al modificarlo.`, 'Desactivar', ()=>guardar('vegetales',{activo:false},v.id), true)}>Desactivar</button>
          </div></td>
        </tr>)}{!mixes.length && <tr><td colSpan={4}>No hay mixes registrados.</td></tr>}</tbody>
      </table></div>
      {form && <Modal titulo={form.id?'Modificar mix':'Nuevo mix'} size="ancho" onClose={cerrar} busy={busy} onSubmit={guardarMix} error={error}
        footer={<AccionesModal onClose={cerrar} busy={busy} texto="Guardar mix"/>}>
        <fieldset disabled={busy} className="modal-mix-grid">
          <div className="modal-columna">
            <label>Nombre<input required minLength={2} value={form.nombre} onChange={e=>modificarMix('nombre',e.target.value)}/></label>
            <label>Ingredientes<textarea rows={3} required value={form.ingredientes} onChange={e=>modificarMix('ingredientes',e.target.value)}/></label>
            <div className="modal-bloque">
              <h3>Precios por peso</h3>
              <div className="modal-pesos-grid modal-pesos-tres">{pesos.map((p,i)=><label key={p}>{etiquetaPeso(p)}<input type="number" required min="0.01" step="0.01" value={form.precios[i]} onChange={e=>modificarMix('precios',form.precios.map((x,j)=>i===j?e.target.value:x))}/></label>)}</div>
            </div>
            <label className="modal-check"><input type="checkbox" checked={form.activo} onChange={e=>modificarMix('activo',e.target.checked)}/> Disponible para la venta</label>
          </div>
          <div className="modal-columna modal-columna-imagen"><h3>Imagen del mix</h3>
            <ImagenModal archivo={form.archivo} ruta={form.imagen} alt={form.nombre || 'Mix'} onFile={archivoMix} onRemove={()=>F(a=>({...a,archivo:null,imagen:null}))}/>
          </div>
        </fieldset>
      </Modal>}
    </> : modo==='ofertas' ? <>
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
    </> : <>
      <div className="comercial-form">
        <h2>Seleccioná productos</h2>
        <div className="producto-acciones">{['todos','vegetal','mix'].map(t=><button key={t} disabled={busy} onClick={()=>I(data.vegetales.filter(v=>t==='todos'||v.categoria===t).map(v=>v.id))}>{t==='todos'?'Todos':t==='mix'?'Mixes':'Vegetales'}</button>)}<button disabled={busy} onClick={()=>I([])}>Limpiar</button></div>
        <div className="producto-cortes-grid">{data.vegetales.map(v=><label key={v.id}><input type="checkbox" disabled={busy} checked={ids.includes(v.id)} onChange={e=>I(a=>e.target.checked?[...a,v.id]:a.filter(id=>id!==v.id))}/>{v.nombre}</label>)}</div>
        <div className="modal-tres-columnas">
          <label>Tipo<select disabled={busy} value={tipo} onChange={e=>T(e.target.value)}><option value="porcentaje">Porcentaje (%)</option><option value="importe">Importe ($)</option></select></label>
          <label>Variación (negativa para disminuir)<input disabled={busy} type="number" value={valor} onChange={e=>V(e.target.value)}/></label>
          <label>Redondeo<select disabled={busy} value={red} onChange={e=>R(e.target.value)}>{[1,10,50,100,500].map(n=><option key={n}>{n}</option>)}</select></label>
        </div>
      </div>
      <div className="producto-tabla-contenedor"><table className="producto-tabla"><thead><tr><th>Producto</th><th>Peso</th><th>Actual</th><th>Nuevo</th></tr></thead><tbody>{filas.map(r=><tr key={r.id}><td>{data.vegetales.find(v=>v.id===r.vegetal_id)?.nombre}</td><td>{r.peso} g</td><td>{moneda(r.precio)}</td><td>{moneda(nuevo(r.precio))}</td></tr>)}</tbody></table></div>
      <button disabled={busy||!filas.length||!Number(valor)||!Number.isFinite(Number(valor))||filas.some(r=>nuevo(r.precio)<=0)} onClick={()=>pedirConfirmacion('Actualizar precios', `¿Aplicar la actualización a ${filas.length} precios? Revisá la vista previa antes de confirmar.`, 'Aplicar actualización', ()=>resultado(supabase.rpc('actualizar_precios',{p_ids:ids,p_porcentaje:tipo==='porcentaje'?Number(valor):0,p_importe:tipo==='importe'?Number(valor):0,p_redondeo:Number(red),p_esperados:Object.fromEntries(filas.map(r=>[r.id,Number(r.precio)]))})))}>Aplicar actualización</button>
    </>}

    {confirmacion && <Modal titulo={confirmacion.titulo} onClose={cerrar} size="chico" busy={busy} error={error} alert
      footer={<AccionesModal onClose={cerrar} busy={busy} peligro={confirmacion.peligro} texto={confirmacion.accion} onConfirm={()=>ejecutar(confirmacion.ejecutarAccion,()=>setConfirmacion(null))}/>}>
      <p>{confirmacion.texto}</p>
    </Modal>}
  </main>
}
