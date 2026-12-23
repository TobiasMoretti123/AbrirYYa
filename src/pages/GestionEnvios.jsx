import {useEffect,useState} from 'react'
import ConfigEnvios from './ConfigEnvios'
import Modal, { AccionesModal } from '../components/Modal'
import {cargarPedidos,cargarMisPedidos,cambiarEstadoPedido,ocultarPedidoCancelado,guardarResena} from '../services/pedidoService'
import {moneda} from '../services/productoService'
const numeroPedido=p=>p.numero_pedido==null?'Sin número':`#${String(p.numero_pedido).padStart(6,'0')}`
const fechaPedido=p=>new Date(p.creado_en).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
const estados=['Pendiente','Confirmado','En preparación','En camino','Entregado','Cancelado']
const estadosVisibles=estados
const siguientes=e=>estados.filter(estado=>estado!==e)
export default function GestionEnvios({clienteId=null}) {
 const admin = !clienteId
 const [seccion, setSeccion] = useState('pedidos')
 const [configOcupada, setConfigOcupada] = useState(false)
 const [configModificada, setConfigModificada] = useState(false)
 const [confirmarSalida, setConfirmarSalida] = useState(null)

 function cambiarSeccion(destino) {
   if (seccion === destino || configOcupada) return
   if (seccion === 'configuracion' && configModificada) { setConfirmarSalida(destino); return }
   setConfigModificada(false)
   setSeccion(destino)
 }

 const verConfiguracion = admin && seccion === 'configuracion'
 return <main className="contenido gestion-productos envios-panel">
   <h1>{admin?'Gestión de envíos':'Mis pedidos'}</h1>
   <p>{admin?(verConfiguracion?'Administrá las tarifas y condiciones de entrega.':'Administrá los pedidos de tus clientes.'):'Consultá el estado de tus compras.'}</p>
   {admin && <div className="envios-pestanas" role="group" aria-label="Secciones de gestión de envíos">
     <button type="button" aria-pressed={!verConfiguracion} className={!verConfiguracion?'seleccionado':''} disabled={configOcupada} onClick={()=>cambiarSeccion('pedidos')}>Pedidos</button>
     <button type="button" aria-pressed={verConfiguracion} className={verConfiguracion?'seleccionado':''} onClick={()=>cambiarSeccion('configuracion')}>Configuración</button>
   </div>}
   {verConfiguracion
     ? <ConfigEnvios onBusyChange={setConfigOcupada} onDirtyChange={setConfigModificada}/>
     : <ListadoPedidos clienteId={clienteId}/>}
   {confirmarSalida && <Modal titulo="Cambios sin guardar" size="chico" onClose={()=>setConfirmarSalida(null)} alert
     footer={<AccionesModal onClose={()=>setConfirmarSalida(null)} cancelar="Seguir editando" texto="Salir sin guardar" peligro
       onConfirm={()=>{setConfigModificada(false);setSeccion(confirmarSalida);setConfirmarSalida(null)}}/>}>
     <p>¿Querés volver a los pedidos sin guardar los cambios de configuración?</p>
   </Modal>}
 </main>
}

function ListadoPedidos({clienteId=null}){
 const admin=!clienteId
 const [pedidos,S]=useState([]),[error,E]=useState(''),[cargando,C]=useState(true),[ocupado,O]=useState(false),[filtro,F]=useState('Todos'),[buscar,B]=useState(''),[abierto,A]=useState(null),[cambio,K]=useState(null),[motivo,M]=useState(''),[borrar,D]=useState(null)
 async function cargar(){C(true);E('');try{S(await (admin?cargarPedidos():cargarMisPedidos(clienteId)))}catch(err){console.error(err);E('No pudimos cargar los pedidos. Intentá nuevamente.')}finally{C(false)}}
 useEffect(()=>{cargar()},[clienteId])
 useEffect(()=>{let activo=true;const actualizar=async()=>{if(document.visibilityState!=='visible'||ocupado||cambio||borrar)return;try{const lista=await (admin?cargarPedidos():cargarMisPedidos(clienteId));if(activo)S(lista)}catch(err){console.error(err)}};const timer=setInterval(actualizar,15000);window.addEventListener('focus',actualizar);return()=>{activo=false;clearInterval(timer);window.removeEventListener('focus',actualizar)}},[clienteId,ocupado,cambio,borrar])
 function elegir(c){M('');K(c)}
 async function eliminar(){if(!borrar||ocupado)return;O(true);E('');try{await ocultarPedidoCancelado(borrar.id);S(a=>a.filter(p=>p.id!==borrar.id));D(null)}catch(err){console.error(err);E('No pudimos eliminar el pedido. Actualizá la lista e intentá nuevamente.');D(null)}finally{O(false)}}
 async function guardar(){if(!cambio||ocupado||(cambio.estado==='Cancelado'&&!motivo.trim()))return;O(true);E('');try{await cambiarEstadoPedido(cambio.id,cambio.anterior,cambio.estado,motivo.trim());S(a=>a.map(p=>p.id===cambio.id?{...p,estado:cambio.estado,motivo_cancelacion:cambio.estado==='Cancelado'?motivo.trim():null}:p));K(null)}catch(err){console.error(err);K(null);E('No pudimos cambiar el estado. Actualizá la lista e intentá nuevamente.')}finally{O(false)}}
 const visibles=pedidos.filter(p=>(filtro==='Todos'||p.estado===filtro)&&`${p.nombre} ${numeroPedido(p)} ${p.numero_pedido ?? ''} ${p.id} ${p.email}`.toLowerCase().includes(buscar.trim().toLowerCase()))
 return <>
 {admin&&<div className="envios-resumen">{estadosVisibles.map(e=><button key={e} className={filtro===e?'seleccionado':''} onClick={()=>F(filtro===e?'Todos':e)}>{e}<strong>{pedidos.filter(p=>p.estado===e).length}</strong></button>)}</div>}
 <div className="envios-filtros">{admin&&<input aria-label="Buscar pedido" placeholder="Buscar cliente o número de pedido…" value={buscar} onChange={e=>B(e.target.value)}/>}<select aria-label="Filtrar estado" value={filtro} onChange={e=>F(e.target.value)}>{['Todos',...estadosVisibles].map(e=><option key={e}>{e}</option>)}</select><button disabled={cargando||ocupado} onClick={cargar}>Actualizar pedidos</button></div>
 {error&&<p className="error" role="alert">{error}</p>}{cargando?<p>Cargando pedidos…</p>:!visibles.length?<p>No hay pedidos para mostrar.</p>:!admin?<div className="mis-pedidos-lista">{visibles.map(p=><PedidoCliente key={p.id} p={p} D={D} ocupado={ocupado} onResena={(id,estrellas,comentario)=>S(a=>a.map(x=>x.id===id?{...x,resena_estrellas:estrellas,resena_comentario:comentario}:x))}/>)}</div>:<div className="producto-tabla-contenedor"><table className="producto-tabla"><thead><tr><th>Pedido / fecha</th>{admin&&<th>Cliente</th>}<th>Total</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{visibles.map(p=><Fila key={p.id} {...{p,admin,abierto,A,K:elegir,D,ocupado}}/>)}</tbody></table></div>}
 {cambio&&<Modal titulo="Confirmar cambio de estado" size="chico" busy={ocupado} onClose={()=>K(null)} alert
    footer={<AccionesModal onClose={()=>K(null)} busy={ocupado} texto="Confirmar" peligro={cambio.estado==='Cancelado'} disabled={cambio.estado==='Cancelado'&&!motivo.trim()} onConfirm={guardar}/>}>
   <p>¿Cambiar de <strong>{cambio.anterior}</strong> a <strong>{cambio.estado}</strong>?</p>
   {cambio.estado==='Cancelado'&&<label>Motivo de cancelación (obligatorio)<textarea value={motivo} maxLength={500} rows={3} disabled={ocupado} onChange={e=>M(e.target.value)} placeholder="Explicá el motivo al cliente…"/><small>{motivo.length}/500</small></label>}
   {cambio.estado==='Entregado'&&<p>El cliente podrá calificar su compra.</p>}
 </Modal>}
 {borrar&&<Modal titulo={`Eliminar pedido ${numeroPedido(borrar)}`} size="chico" busy={ocupado} onClose={()=>D(null)} alert
    footer={<AccionesModal onClose={()=>D(null)} busy={ocupado} texto="Sí, eliminar" cancelar="Conservar pedido" textoBusy="Eliminando…" peligro onConfirm={eliminar}/>}>
   <p>Dejará de aparecer en tu lista. La otra parte conservará su historial.</p>
 </Modal>}
 </>
}
import {Fragment} from 'react'
function Fila({p,admin,abierto,A,K,D,ocupado}){return <Fragment><tr><td><strong>{numeroPedido(p)}</strong><br/>{fechaPedido(p)}</td>{admin&&<td>{p.nombre}</td>}<td>{moneda(p.total)}</td><td><span className={'envios-estado estado-'+estados.indexOf(p.estado)}>{p.estado}</span></td><td><button onClick={()=>A(abierto===p.id?null:p.id)}>{abierto===p.id?'Ocultar':'Ver pedido'}</button>{admin&&siguientes(p.estado).length>0&&<select aria-label="Cambiar estado" disabled={ocupado} value="" onChange={e=>K({id:p.id,anterior:p.estado,estado:e.target.value})}><option value="" disabled>Cambiar estado</option>{siguientes(p.estado).map(e=><option key={e}>{e}</option>)}</select>}{p.estado==='Cancelado'&&<button className="pedido-eliminar" disabled={ocupado} onClick={()=>D(p)}>Eliminar pedido</button>}</td></tr>{abierto===p.id&&<tr><td colSpan={admin?5:4}><article className="pedido-card"><h3>Datos de entrega</h3>{['envio','retiro'].includes(p.metodo_entrega)&&<p>{p.metodo_entrega==='retiro'?'Retiro en local':'Envío a domicilio'} · Envío: {moneda(p.costo_envio??0)}</p>}<p>{p.nombre}<br/>{p.email}<br/>{p.telefono}<br/>{p.direccion}</p>{p.municipio_envio&&<p><strong>Zona de entrega:</strong> {p.municipio_envio}{Number(p.costo_envio)===0?' · Envío sin costo':''}</p>}{admin&&p.destino_lat!=null&&p.destino_lng!=null&&<p><a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${p.destino_lat},${p.destino_lng}`}>Ver ubicación de entrega</a></p>}{!admin&&p.estado!=='Cancelado'&&<div className="envios-progreso">{estados.slice(0,5).map((e,i)=><span key={e} className={i<=estados.indexOf(p.estado)?'completo':''}>{e}</span>)}</div>}{p.estado==='Cancelado'&&<Motivo p={p}/>} {p.resena_estrellas&&<div className="pedido-resena"><strong>Reseña del cliente</strong><Estrellas valor={p.resena_estrellas}/><p>{p.resena_comentario}</p></div>}<table className="producto-tabla"><thead><tr><th>Producto</th><th>Corte</th><th>Peso</th><th>Cantidad</th><th>Subtotal</th></tr></thead><tbody>{p.pedido_detalles.map(d=><tr key={d.id}><td>{d.nombre}</td><td>{d.corte}</td><td>{d.peso} g</td><td>{d.cantidad}</td><td>{moneda(d.precio*d.cantidad)}</td></tr>)}</tbody></table><h3>Total: {moneda(p.total)}</h3></article></td></tr>}</Fragment>}

const mensajesEstado=['Recibimos tu pedido. Pronto lo confirmaremos.','Tu pedido fue confirmado.','Estamos preparando los productos de tu pedido.','¡Tu pedido está en camino!','Tu pedido fue entregado. ¡Gracias por elegirnos!']
function IconoPaso({i,completo}){
 const paths=['M12 7v5l3 2 M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18','M5 12l4 4L19 6','M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 5 9-5 M12 12v9','M3 5h12v12H3z M15 9h4l3 4v4h-7 M7 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M18 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M8 12l3 3 5-6']
 return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={completo?paths[1]:paths[i]}/></svg>
}
function Motivo({p}){return <div className="pedido-motivo"><strong>Motivo de cancelación</strong><p>{p.motivo_cancelacion||'No se registró un motivo.'}</p></div>}
function PedidoCliente({p,D,ocupado,onResena}){
 const [detalle,setDetalle]=useState(false)
 const paso=estados.indexOf(p.estado)
 return <article className="mis-pedido-card">
 <header className="mis-pedido-cabecera"><div><strong>Pedido {numeroPedido(p)}</strong><small>{fechaPedido(p)}</small></div><span className={'envios-estado estado-'+paso}>{p.estado}</span></header>
 {paso>=0&&paso<5?<><ol className="mis-pedido-progreso" aria-label="Progreso del pedido">{estados.slice(0,5).map((e,i)=><li key={e} className={i<=paso?'alcanzado':''} aria-current={i===paso?'step':undefined}><span className="mis-pedido-icono"><IconoPaso i={i} completo={i<paso}/></span><span className="mis-pedido-etapa">{e}</span></li>)}</ol><p className="mis-pedido-mensaje">{mensajesEstado[paso]}</p></>:<p className={paso===5?'mis-pedido-cancelado':'mis-pedido-mensaje'}>{paso===5?'Este pedido fue cancelado.':'Estado del pedido no disponible.'}</p>}
 {paso===5&&<Motivo p={p}/>}
 <div className="mis-pedido-total"><strong>Total de la compra</strong><strong>{moneda(p.total)}</strong></div>
 <button type="button" className="mis-pedido-detalle" aria-expanded={detalle} onClick={()=>setDetalle(v=>!v)}>{detalle?'Ocultar detalle':'Ver detalle de la compra'} <span aria-hidden="true">{detalle?'⌃':'⌄'}</span></button>
 {detalle&&<div className="mis-pedido-contenido"><h3>Datos de entrega</h3>{['envio','retiro'].includes(p.metodo_entrega)&&<p>{p.metodo_entrega==='retiro'?'Retiro en local':'Envío a domicilio'} · Envío: {moneda(p.costo_envio??0)}</p>}<p>{p.nombre}<br/>{p.email}<br/>{p.telefono}<br/>{p.direccion}</p>{p.municipio_envio&&<p><strong>Zona de entrega:</strong> {p.municipio_envio}{Number(p.costo_envio)===0?' · Envío sin costo':''}</p>}<h3>Productos</h3>{(p.pedido_detalles??[]).map(d=><div className="mis-pedido-item" key={d.id}><div><strong>{d.nombre}</strong><small>{d.corte==='Mix'?'':d.corte+' · '}{d.peso} g · {d.cantidad} unidad(es)</small></div><strong>{moneda(d.precio*d.cantidad)}</strong></div>)}</div>}
 {paso===4&&<Resena p={p} onResena={onResena}/> }
 {paso===5&&<button className="pedido-eliminar" disabled={ocupado} onClick={()=>D(p)}>Eliminar pedido</button>}
 </article>
}

function Estrellas({valor}){
 const n=Math.max(0,Math.min(5,Math.trunc(Number(valor)||0)))
 return <div className="resena-visual" role="img" aria-label={`${n} de 5 estrellas`}><span aria-hidden="true">{[1,2,3,4,5].map(i=><span key={i} className={i<=n?'estrella-llena':'estrella-vacia'}>{i<=n?'★':'☆'}</span>)}</span><small aria-hidden="true">{n}/5</small></div>
}
function Resena({p,onResena}){
 const [visible,V]=useState(false)
 const [editar,E]=useState(false),[estrellas,S]=useState(p.resena_estrellas||0),[comentario,C]=useState(p.resena_comentario||''),[ocupado,O]=useState(false),[error,X]=useState('')
 async function guardar(e){e.preventDefault();if(ocupado||!estrellas)return;O(true);X('');try{await guardarResena(p.id,estrellas,comentario.trim());onResena(p.id,estrellas,comentario.trim());E(false)}catch(err){console.error(err);X('No pudimos guardar tu reseña. Intentá nuevamente.')}finally{O(false)}}
 return <div className="resena-desplegable"><button type="button" className="mis-pedido-detalle" aria-expanded={visible} disabled={ocupado} onClick={()=>{V(v=>!v);E(!visible&&!p.resena_estrellas);S(p.resena_estrellas||0);C(p.resena_comentario||'');X('')}}>{visible?'Ocultar reseña':p.resena_estrellas?'Ver mi reseña':'Dejar una reseña'} <span aria-hidden="true">{visible?'⌃':'⌄'}</span></button>{visible&&<section className="pedido-resena">{!editar?<><h3>{p.resena_estrellas?'Tu calificación':'¿Cómo fue tu experiencia?'}</h3>{p.resena_estrellas&&<><Estrellas valor={p.resena_estrellas}/><p>{p.resena_comentario}</p></>}<button type="button" onClick={()=>{S(p.resena_estrellas||0);C(p.resena_comentario||'');E(true)}}>{p.resena_estrellas?'Editar reseña':'Calificar mi compra'}</button></>:<form onSubmit={guardar}><h3>¿Qué te pareció tu compra?</h3><div className="resena-estrellas" role="group" aria-label="Calificación">{[1,2,3,4,5].map(n=><button key={n} type="button" disabled={ocupado} aria-label={`${n} de 5 estrellas`} aria-pressed={n===estrellas} onClick={()=>S(n)}>{n<=estrellas?'★':'☆'}</button>)}</div><p>{['Seleccioná una calificación','Muy mala','Mala','Regular','Muy buena','Excelente'][estrellas]}</p><label>Comentario (opcional)<textarea value={comentario} maxLength={500} rows={3} disabled={ocupado} onChange={e=>C(e.target.value)}/></label><small>{comentario.length}/500</small>{error&&<p role="alert" className="error">{error}</p>}<button disabled={ocupado||!estrellas} type="submit">{ocupado?'Guardando…':'Enviar reseña'}</button><button type="button" disabled={ocupado} onClick={()=>{E(false);V(false)}}>Más tarde</button></form>}</section>}</div>
}
