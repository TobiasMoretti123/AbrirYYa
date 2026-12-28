import IndicadorCarga from '../components/IndicadorCarga'
import { clavePresentacion, etiquetaPresentacion } from '../utils/presentaciones'
import {useEffect,useState} from 'react'
import ContactosVendedores from '../components/ContactosVendedores'
import Modal, { AccionesModal } from '../components/Modal'
import {cargarPedidos,cargarMisPedidos,cambiarEstadoPedido,ocultarPedidoCancelado,guardarResena} from '../services/pedidoService'
import {moneda} from '../services/productoService'
import PanelListado from '../components/PanelListado'
import ConfigEnvios from './ConfigEnvios'
import { etiquetaMetodoEntrega } from '../utils/envios'
import {numeroPedido, filtrarPedidosAdmin, resumenCompra} from '../utils/listadosAdmin'
const fechaPedido=p=>new Date(p.creado_en).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const fechaCompra=p=>new Date(p.creado_en).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric'})
const horaCompra=p=>new Date(p.creado_en).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',hour12:false})
const estados=['Pendiente','Confirmado','En preparación','En camino','Entregado','Cancelado']
const estadosVisibles=estados
const siguientes=e=>estados.filter(estado=>estado!==e)
export default function GestionEnvios({clienteId=null}) {
 const admin = !clienteId
 return <main className={`contenido gestion-productos envios-panel ${admin ? 'admin-listado-pagina envios-listado-pagina' : 'cliente-pedidos-pagina'}`}>
   <div className="admin-listado-titulo"><div><h1>{admin?'Gestión de envíos':'Mis pedidos'}</h1>
   <p>{admin?'Administrá los pedidos de tus clientes.':'Consultá el estado de tus compras.'}</p></div>{admin&&<ConfigEnvios/>}</div>
   <ListadoPedidos clienteId={clienteId}/>
 </main>
}

function ListadoPedidos({clienteId=null}){
 const admin=!clienteId
 const [pedidos,S]=useState([]),[error,E]=useState(''),[cargando,C]=useState(true),[ocupado,O]=useState(false),[filtro,F]=useState('Todos'),[buscar,B]=useState(''),[abierto,A]=useState(null),[cambio,K]=useState(null),[motivo,M]=useState(''),[borrar,D]=useState(null)
 async function cargar(){C(true);E('');try{S(await (admin?cargarPedidos():cargarMisPedidos(clienteId)))}catch(err){console.error(err);E('No pudimos cargar los pedidos. Intentá nuevamente.')}finally{C(false)}}
 useEffect(()=>{cargar()},[clienteId])
 useEffect(()=>{let activo=true;const actualizar=async()=>{if(document.visibilityState!=='visible'||ocupado||cambio||borrar||abierto)return;try{const lista=await (admin?cargarPedidos():cargarMisPedidos(clienteId));if(activo)S(lista)}catch(err){console.error(err)}};const timer=setInterval(actualizar,15000);window.addEventListener('focus',actualizar);return()=>{activo=false;clearInterval(timer);window.removeEventListener('focus',actualizar)}},[clienteId,ocupado,cambio,borrar,abierto])
 function elegir(c){M('');K(c)}
 async function eliminar(){if(!borrar||ocupado)return;O(true);E('');try{await ocultarPedidoCancelado(borrar.id);S(a=>a.filter(p=>p.id!==borrar.id));D(null)}catch(err){console.error(err);E('No pudimos eliminar el pedido. Actualizá la lista e intentá nuevamente.');D(null)}finally{O(false)}}
 async function guardar(){if(!cambio||ocupado||(cambio.estado==='Cancelado'&&!motivo.trim()))return;O(true);E('');try{await cambiarEstadoPedido(cambio.id,cambio.anterior,cambio.estado,motivo.trim());S(a=>a.map(p=>p.id===cambio.id?{...p,estado:cambio.estado,motivo_cancelacion:cambio.estado==='Cancelado'?motivo.trim():null}:p));K(null)}catch(err){console.error(err);K(null);E('No pudimos cambiar el estado. Actualizá la lista e intentá nuevamente.')}finally{O(false)}}
 const visibles=filtrarPedidosAdmin(pedidos,buscar,filtro)
 const detalle=pedidos.find(p=>p.id===abierto)
 useEffect(()=>{if(abierto && !detalle && !cargando) A(null)},[abierto,detalle,cargando])
 const filtros=<>
   {admin&&<label className="admin-listado-busqueda">Buscar pedido<input type="search" placeholder="Cliente, número de pedido o email…" value={buscar} onChange={e=>B(e.target.value)}/></label>}
   <label>Estado<select value={filtro} onChange={e=>F(e.target.value)}>{['Todos',...estadosVisibles].map(e=><option key={e}>{e}</option>)}</select></label>
   <button type="button" disabled={cargando||ocupado} onClick={cargar}>Actualizar pedidos</button>
 </>
 return <>
 {admin&&<div className="envios-resumen envios-resumen-compacto">{estadosVisibles.map(e=><button type="button" key={e} aria-pressed={filtro===e} className={filtro===e?'seleccionado':''} onClick={()=>F(filtro===e?'Todos':e)}>{e}<strong>{cargando?'…':pedidos.filter(p=>p.estado===e).length}</strong></button>)}</div>}
 {error&&<p className="error admin-listado-aviso" role="alert">{error}</p>}
 {admin ? <PanelListado etiqueta="Listado de pedidos" reiniciar={JSON.stringify([buscar,filtro])}
   controles={filtros} resumen={<><strong>{cargando ? 'Cargando pedidos' : `${visibles.length} de ${pedidos.length} pedidos`}</strong><span>{filtro==='Todos'?'Todos los estados':filtro}</span></>}>
   <table className="producto-tabla admin-listado-tabla admin-envios-tabla">
     <thead><tr><th scope="col">Pedido / fecha</th><th scope="col">Cliente</th><th scope="col">Total</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
     <tbody>{cargando ? <tr><td colSpan={5}><IndicadorCarga texto="Cargando pedidos…" /></td></tr> : !visibles.length ? <tr><td colSpan={5}>{error?"No pudimos obtener los pedidos. Actualizá para reintentar.":"No hay pedidos para mostrar."}</td></tr> : visibles.map(p=><Fila key={p.id} {...{p,A,K:elegir,D,ocupado}}/>)}</tbody>
   </table>
 </PanelListado> : <PanelListado etiqueta="Mis pedidos" reiniciar={filtro} controles={filtros}
   resumen={<><strong>{cargando ? 'Cargando pedidos' : `${visibles.length} de ${pedidos.length} pedidos`}</strong><span>{filtro==='Todos'?'Todos los estados':filtro}</span></>}>
   {cargando ? <div className="mis-pedidos-vacio"><IndicadorCarga texto="Cargando pedidos…" /></div> : !visibles.length ? <p className="mis-pedidos-vacio">{error?"No pudimos obtener los pedidos. Actualizá para reintentar.":"No hay pedidos para mostrar."}</p> : <div className="mis-pedidos-lista">{visibles.map(p=><PedidoCliente key={p.id} p={p} D={D} ocupado={ocupado} onDetalle={()=>A(p.id)}/>)}</div>}
 </PanelListado>}
 {detalle && <DetallePedido key={detalle.id} p={detalle} admin={admin} onClose={()=>A(null)} onResena={(id,estrellas,comentario)=>S(a=>a.map(x=>x.id===id?{...x,resena_estrellas:estrellas,resena_comentario:comentario}:x))}/>}
 {cambio&&<Modal titulo="Confirmar cambio de estado" size="chico" busy={ocupado} onClose={()=>K(null)} alert
    footer={<AccionesModal onClose={()=>K(null)} busy={ocupado} texto="Confirmar" peligro={cambio.estado==='Cancelado'} disabled={cambio.estado==='Cancelado'&&!motivo.trim()} onConfirm={guardar}/>}>
   <p>¿Cambiar de <strong>{cambio.anterior}</strong> a <strong>{cambio.estado}</strong>?</p>
   {cambio.estado==='Cancelado'&&<label>Motivo de cancelación (obligatorio)<textarea value={motivo} maxLength={500} rows={3} disabled={ocupado} onChange={e=>M(e.target.value)} placeholder="Explicá el motivo al cliente…"/><small>{motivo.length}/500</small></label>}
   {cambio.estado==='Entregado'&&<p>El cliente podrá calificar su compra.</p>}
 </Modal>}
 {borrar&&<Modal titulo={admin?`Eliminar pedido ${numeroPedido(borrar)}`:`Eliminar compra del ${fechaCompra(borrar)}`} size="chico" busy={ocupado} onClose={()=>D(null)} alert
    footer={<AccionesModal onClose={()=>D(null)} busy={ocupado} texto="Sí, eliminar" cancelar="Conservar pedido" textoBusy="Eliminando…" peligro onConfirm={eliminar}/>}>
   <p>Dejará de aparecer en tu lista. La otra parte conservará su historial.</p>
 </Modal>}
 </>
}
function Fila({p,A,K,D,ocupado}) {
 return <tr>
   <td><strong>{numeroPedido(p)}</strong><small>{fechaPedido(p)}</small></td>
   <td><strong>{p.nombre}</strong><small>{etiquetaMetodoEntrega(p.metodo_entrega)}</small></td>
   <td className="admin-precio">{moneda(p.total)}</td>
   <td><span className={'envios-estado estado-'+estados.indexOf(p.estado)}>{p.estado}</span></td>
   <td><div className="envios-fila-acciones">
     <button type="button" className="producto-editar" disabled={ocupado} onClick={()=>A(p.id)}>Ver pedido</button>
     {siguientes(p.estado).length>0&&<select aria-label={`Cambiar estado de ${numeroPedido(p)}`} disabled={ocupado} value="" onChange={e=>K({id:p.id,anterior:p.estado,estado:e.target.value})}><option value="" disabled>Cambiar estado</option>{siguientes(p.estado).map(e=><option key={e}>{e}</option>)}</select>}
     {p.estado==='Cancelado'&&<button type="button" className="pedido-eliminar" disabled={ocupado} onClick={()=>D(p)}>Eliminar pedido</button>}
   </div></td>
 </tr>
}

export function DetallePedido({p,admin,onClose,onResena}){
 const {items,subtotal,envio,total}=resumenCompra(p)
 const metodo=etiquetaMetodoEntrega(p.metodo_entrega)
 const valorado=Number(p.resena_estrellas)>0
 const puedeResenar=!admin&&p.estado==='Entregado'&&typeof onResena==='function'
 const [editar,E]=useState(false),[estrellas,S]=useState(0),[comentario,C]=useState(''),[ocupado,O]=useState(false),[error,X]=useState('')
 const calificacionValida=Number.isInteger(estrellas)&&estrellas>=1&&estrellas<=5
 function iniciarEdicion(){S(Number(p.resena_estrellas)||0);C(p.resena_comentario||'');X('');E(true)}
 function cancelarEdicion(){if(!ocupado){E(false);X('')}}
 async function guardar(e){
   e.preventDefault()
   if(ocupado||!puedeResenar||!calificacionValida)return
   O(true);X('')
   try{
     const texto=comentario.trim()
     await guardarResena(p.id,estrellas,texto)
     onResena(p.id,estrellas,texto)
     E(false)
   }catch(err){console.error(err);X('No pudimos guardar tu reseña. Intentá nuevamente.')}
   finally{O(false)}
 }
 return <Modal titulo={admin?`Detalle del pedido ${numeroPedido(p)}`:'Detalle de la compra'} size="ancho" className="pedido-detalle-modal" onClose={onClose} busy={ocupado}
   footer={<div className="pedido-detalle-pie"><div><span>Total de la compra</span><strong>{moneda(total)}</strong></div><button type="button" className="modal-btn-primario" disabled={ocupado} onClick={onClose}>Cerrar</button></div>}>
   <div className="pedido-detalle-cabecera"><div><span>{fechaPedido(p)}</span>{!admin&&p.numero_pedido!=null&&<small className="pedido-referencia">Referencia: {numeroPedido(p)}</small>}</div><span className={'envios-estado estado-'+estados.indexOf(p.estado)}>{p.estado}</span></div>
   <div className="pedido-detalle-grid">
     <div className="pedido-detalle-bloque"><h3>Datos del cliente</h3><strong>{p.nombre}</strong><span>{p.email || 'Sin email'}</span><span>{p.telefono || 'Sin teléfono'}</span></div>
     <div className="pedido-detalle-bloque"><h3>Entrega</h3><strong>{metodo}</strong><span>{p.metodo_entrega==='coordinar'?'Lugar y horario a acordar':p.direccion || 'Sin dirección registrada'}</span>{p.municipio_envio&&<span>Zona: {p.municipio_envio}</span>}
       {admin&&p.destino_lat!=null&&p.destino_lng!=null&&<a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.destino_lat+','+p.destino_lng)}`}>Ver ubicación de entrega</a>}
     </div>
   </div>
   {!admin&&p.metodo_entrega==='coordinar'&&!['Cancelado','Entregado'].includes(p.estado)&&<ContactosVendedores/>}
   {p.estado==='Cancelado'&&<Motivo p={p}/>}
   <h3 className="pedido-detalle-subtitulo">Productos de la compra</h3>
   <div className="pedido-detalle-tabla-scroll"><table className="producto-tabla pedido-detalle-tabla">
     <thead><tr><th scope="col">Producto</th><th scope="col">Presentación</th><th scope="col">Cant.</th><th scope="col">Precio unit.</th><th scope="col">Subtotal</th></tr></thead>
     <tbody>{items.map(d=><tr key={d.id}><td><strong>{d.nombre}</strong>{d.corte&&d.corte!=='Mix'&&<small>{d.corte}</small>}</td><td>{etiquetaPresentacion(clavePresentacion(d))}</td><td>{d.cantidad}</td><td>{moneda(d.precio)}</td><td>{moneda(Number(d.precio)*Number(d.cantidad))}</td></tr>)}
       {!items.length&&<tr><td colSpan={5}>No hay detalles registrados para este pedido.</td></tr>}
     </tbody>
   </table></div>
   <div className="pedido-detalle-costos"><div><span>Subtotal de productos</span><strong>{moneda(subtotal)}</strong></div><div><span>{p.metodo_entrega==='coordinar'?'Envío a coordinar':p.metodo_entrega==='retiro'?'Retiro anterior':'Envío'}</span><strong>{p.metodo_entrega==='coordinar'?'A acordar':envio===0?'Sin costo':moneda(envio)}</strong></div></div>
   {(puedeResenar||valorado)&&<div className="pedido-resena pedido-detalle-resena">
     <div className="pedido-resena-titulo"><h3>{admin?'Reseña del cliente':'Tu reseña'}</h3>
       {!editar&&puedeResenar&&<button type="button" className="modal-btn-secundario" onClick={iniciarEdicion}>{valorado?'Editar reseña':'Dejar una reseña'}</button>}
     </div>
     {editar&&puedeResenar?<form className="pedido-resena-edicion" onSubmit={guardar}>
       <div className="resena-estrellas" role="group" aria-label="Calificación">{[1,2,3,4,5].map(n=><button key={n} type="button" disabled={ocupado} aria-label={`${n} de 5 estrellas`} aria-pressed={n===estrellas} onClick={()=>S(n)}>{n<=estrellas?'★':'☆'}</button>)}</div>
       <p>{['Seleccioná una calificación','Muy mala','Mala','Regular','Muy buena','Excelente'][estrellas]||'Seleccioná una calificación'}</p>
       <label>Comentario (opcional)<textarea value={comentario} maxLength={500} rows={3} disabled={ocupado} onChange={e=>C(e.target.value)}/></label>
       <small>{comentario.length}/500</small>
       {error&&<p className="app-modal-error" role="alert">{error}</p>}
       <div className="pedido-resena-acciones"><AccionesModal onClose={cancelarEdicion} busy={ocupado} texto={valorado?'Guardar cambios':'Enviar reseña'} disabled={!calificacionValida}/></div>
     </form>:valorado?<><Estrellas valor={p.resena_estrellas}/>{p.resena_comentario&&<p>{p.resena_comentario}</p>}</>:<p>Contanos cómo fue tu experiencia con esta compra.</p>}
   </div>}
 </Modal>
}

function IconoPaso({i,completo}){
 const paths=['M12 7v5l3 2 M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18','M5 12l4 4L19 6','M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 5 9-5 M12 12v9','M3 5h12v12H3z M15 9h4l3 4v4h-7 M7 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M18 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M8 12l3 3 5-6']
 return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={completo?paths[1]:paths[i]}/></svg>
}
function Motivo({p}){return <div className="pedido-motivo"><strong>Motivo de cancelación</strong><p>{p.motivo_cancelacion||'No se registró un motivo.'}</p></div>}
function PedidoCliente({p,D,ocupado,onDetalle}){
 const paso=estados.indexOf(p.estado)
 return <article className="mis-pedido-card">
 <header className="mis-pedido-cabecera">
   <div><strong>Compra del {fechaCompra(p)}</strong><small>{horaCompra(p)}{['envio','coordinar','retiro'].includes(p.metodo_entrega)?` · ${etiquetaMetodoEntrega(p.metodo_entrega)}`:null}</small></div>
   <span className={'envios-estado estado-'+paso}>{p.estado}</span>
 </header>
 {paso>=0&&paso<5?<ol className="mis-pedido-progreso" aria-label="Progreso del pedido">{estados.slice(0,5).map((e,i)=><li key={e} className={i<=paso?'alcanzado':''} aria-current={i===paso?'step':undefined}><span className="mis-pedido-icono"><IconoPaso i={i} completo={i<paso}/></span><span className="mis-pedido-etapa">{e}</span></li>)}</ol>:<div className="mis-pedido-cancelado">{paso===5?<><strong>Motivo de cancelación</strong><p>{p.motivo_cancelacion||'No se registró un motivo.'}</p></>:'Estado del pedido no disponible.'}</div>}
 <div className="mis-pedido-pie">
   <div className="mis-pedido-total"><small>{p.metodo_entrega==='coordinar'?'Total de productos':'Total de la compra'}</small><strong>{moneda(p.total)}</strong></div>
   <div className="mis-pedido-acciones">
     {paso===4&&Number(p.resena_estrellas)>0&&<span className="mis-pedido-resena-hecha"><span aria-hidden="true">✓</span> Reseña realizada</span>}
     {paso===4&&!Number(p.resena_estrellas)&&<span className="mis-pedido-resena-pendiente">Podés dejar una reseña</span>}
     <button type="button" className="mis-pedido-detalle" onClick={onDetalle}>Ver detalle de la compra <span aria-hidden="true">›</span></button>
     {paso===5&&<button type="button" className="pedido-eliminar" disabled={ocupado} onClick={()=>D(p)}>Eliminar pedido</button>}
   </div>
 </div>
 </article>
}

function Estrellas({valor}){
 const n=Math.max(0,Math.min(5,Math.trunc(Number(valor)||0)))
 return <div className="resena-visual" role="img" aria-label={`${n} de 5 estrellas`}><span aria-hidden="true">{[1,2,3,4,5].map(i=><span key={i} className={i<=n?'estrella-llena':'estrella-vacia'}>{i<=n?'★':'☆'}</span>)}</span><small aria-hidden="true">{n}/5</small></div>
}
