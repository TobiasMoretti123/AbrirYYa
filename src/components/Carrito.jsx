import ImagenConCarga from './ImagenConCarga'
import IndicadorCarga from './IndicadorCarga'
import { clavePresentacion, etiquetaPresentacion } from '../utils/presentaciones'
import Modal from './Modal'
import {useEffect,useState} from 'react'
import DomicilioEditor from './DomicilioEditor'
import ContactosVendedores from './ContactosVendedores'
import {supabase} from '../services/supabase'
import { moneda, imagenUrl } from '../services/productoService'
import { normalizarMinimoEnvioGratis } from '../utils/envios'
import { importeCantidad, subtotalCarrito, cantidadValida, MAX_CANTIDAD } from '../utils/tienda'
export default function Carrito({usuario,onGuardarDomicilio,items,onQuitar,onCambiarCantidad,onCerrar,onSeguirComprando,onComprar,ocupado,error}) {
 const total=subtotalCarrito(items)
 const [metodo,M]=useState('envio'),[dir,D]=useState({direccion:usuario.direccion||'',referencias:usuario.referencias||'',domicilioBusqueda:usuario.domicilioBusqueda??null}),[q,Q]=useState(null),[busy,B]=useState(false),[err,E]=useState('')
 const [ahora,setAhora]=useState(Date.now)
 const [intento,reintentar]=useState(0)
 const [minimoGratis,setMinimoGratis]=useState(null)
 useEffect(()=>{
   let activo=true
   supabase.rpc('minimo_envio_gratis').then(({data,error})=>{
     if(activo&&!error) setMinimoGratis(anterior=>anterior??normalizarMinimoEnvioGratis(data))
   }).catch(()=>{/* La cotización volverá a informar el importe vigente. */})
   return ()=>{activo=false}
 },[])
 const [editarDomicilio,EditarDomicilio]=useState(false)
 const firma=JSON.stringify([metodo,metodo==='envio'?dir:null,total])
 const listo=items.length>0&&(metodo==='coordinar'||(!!dir.domicilioBusqueda&&!!dir.direccion.trim()&&!editarDomicilio))
 const valida=listo&&q?.firma===firma&&Date.parse(q.vence)>Math.max(ahora,Date.now())
 const vencida=listo&&q?.firma===firma&&!valida
 // La cotización usa una instantánea de la política que se verificará al comprar.
 const minimoCotizado=valida?normalizarMinimoEnvioGratis(q.gratis_desde):null
 const minimoVisible=minimoCotizado??minimoGratis
 useEffect(()=>{if(!q)return;const timer=setInterval(()=>setAhora(Date.now()),1000);return ()=>clearInterval(timer)},[q])
 useEffect(()=>{
   let activo=true
   const controller=new AbortController()
   if(!listo||ocupado){B(false);return ()=>controller.abort()}
   const [metodoActual,direccion,subtotalActual]=JSON.parse(firma)
   const timer=setTimeout(async()=>{
     B(true);E('');Q(null)
     try{
       const {data,error}=await supabase.functions.invoke('cotizar-envio',{body:{metodo:metodoActual,...direccion,subtotal:subtotalActual},signal:controller.signal})
       if(error){let msg=error.message;let codigo;try{const detalle=await error.context.json();msg=detalle.error||msg;codigo=detalle.codigo}catch{/* respuesta sin JSON */}if(activo&&codigo==='DOMICILIO_INVALIDO'){D(a=>({...a,domicilioBusqueda:null}));EditarDomicilio(true);}throw Error(msg)}
       if(activo){
         setAhora(Date.now());Q({...data,firma})
         const minimo=normalizarMinimoEnvioGratis(data.gratis_desde)
         if(minimo!==null) setMinimoGratis(minimo)
       }
     }catch(e){if(activo)E({firma,mensaje:e.message})}finally{if(activo)B(false)}
   },800)
   return ()=>{activo=false;clearTimeout(timer);controller.abort()}
 },[firma,listo,intento,ocupado])
 const cambiarMetodo=v=>{EditarDomicilio(false);Q(null);E('');B(false);M(v)}
 const subtotal=subtotalCarrito(items.map(p=>({...p,precio:p.precioOriginal ?? p.precio})))
 const ahorro=subtotal-total
 const cantidad=items.reduce((s,p)=>s+p.cantidad,0)
 const acciones = <>
   {!!items.length&&<div className="carrito-total modal-carrito-total"><strong>{valida&&metodo==='envio'?'Total de la compra':'Subtotal de productos'}</strong><strong>{moneda(total+(valida?Number(q.precio):0))}</strong></div>}
   <button type="button" className="modal-btn-secundario" disabled={ocupado} onClick={onSeguirComprando ?? onCerrar}>Seguir comprando</button>
   {!!items.length&&<button type="button" className="modal-btn-primario" disabled={ocupado||busy||!valida} onClick={()=>{if(Date.parse(q.vence)<=Date.now()){setAhora(Date.now());return}onComprar(q.id,metodo)}}>{ocupado?<IndicadorCarga compacto texto="Registrando pedido…"/>:'Confirmar compra'}</button>}
 </>
 return <Modal titulo="Mi carrito" size="carrito" className="carrito-modal" onClose={onCerrar} busy={ocupado} footer={acciones} error={error}>
 <p className="carrito-secundario">{cantidad} {cantidad===1?'unidad':'unidades'} en tu carrito</p>
 {!items.length?<p>Tu carrito está vacío. ¡Elegí tus vegetales favoritos!</p>:items.map(p=><article className="carrito-item" key={p.id}>
 {p.imagen?<ImagenConCarga className="carrito-foto" variante="miniatura" src={imagenUrl(p.imagen)} alt=""/>:<div className="carrito-foto carrito-placeholder" aria-hidden="true">🌿</div>}
 <div className="carrito-datos"><strong>{p.nombre}</strong><p>{p.corte==='Mix'?'Mezcla':p.corte} · {etiquetaPresentacion(clavePresentacion(p))}</p><small>{moneda(p.precio)} / unidad</small>
 {onCambiarCantidad&&<div className="carrito-cantidad" role="group" aria-label={`Cantidad en carrito de ${p.nombre}, ${p.corte}, ${etiquetaPresentacion(clavePresentacion(p))}`}>
 <button type="button" disabled={ocupado||p.cantidad<=1} aria-label={`Restar una unidad de ${p.nombre}, ${p.corte}, ${etiquetaPresentacion(clavePresentacion(p))}`} onClick={()=>onCambiarCantidad(p.id,p.cantidad-1)}>−</button>
 <input type="number" min="1" max={MAX_CANTIDAD} step="1" inputMode="numeric" aria-label={`Unidades en carrito de ${p.nombre}, ${p.corte}, ${etiquetaPresentacion(clavePresentacion(p))}`} disabled={ocupado} value={p.cantidad} onFocus={e=>e.target.select()} onChange={e=>{if(cantidadValida(e.target.value))onCambiarCantidad(p.id,Number(e.target.value))}}/>
 <button type="button" disabled={ocupado||p.cantidad>=MAX_CANTIDAD} aria-label={`Sumar una unidad de ${p.nombre}, ${p.corte}, ${etiquetaPresentacion(clavePresentacion(p))}`} onClick={()=>onCambiarCantidad(p.id,p.cantidad+1)}>+</button>
 </div>}
 </div>
 <div className="carrito-subtotal">{p.precioOriginal>p.precio && <del className="oferta-original">{moneda(importeCantidad(p.precioOriginal,p.cantidad))}</del>}<strong>{moneda(importeCantidad(p.precio,p.cantidad))}</strong><button type="button" className="carrito-quitar" disabled={ocupado} onClick={()=>onQuitar(p.id)} aria-label={`Quitar ${p.nombre}, ${p.corte}, ${etiquetaPresentacion(clavePresentacion(p))}`}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button></div>
 </article>)}
 {!!items.length&&<>{ahorro>0.005 && <div className="carrito-resumen-oferta"><div><span>Subtotal sin descuentos</span><span>{moneda(subtotal)}</span></div><div className="oferta-ahorro"><span>Descuentos aplicados</span><strong>− {moneda(ahorro)}</strong></div></div>}<div className="envio-config envio-carrito">
 <label>Método de entrega<select disabled={ocupado} value={metodo} onChange={e=>cambiarMetodo(e.target.value)}><option value="envio">Envío a domicilio</option><option value="coordinar">Coordinar con el vendedor</option></select></label>
 {metodo==='envio'&&<section className="envio-panel"><h3>Domicilio de entrega</h3><p className="envio-promocion"><strong>Envíos a todo el AMBA.</strong> {minimoVisible!==null?<> Envío gratis desde {moneda(minimoVisible)} únicamente en Avellaneda, Lanús y CABA.</>:<> Promoción de envío gratuito exclusiva para Avellaneda, Lanús y CABA. Consultá el mínimo vigente al cotizar.</>}</p>{dir.direccion&&<p>{dir.direccion}</p>}{dir.referencias&&<small>{dir.referencias}</small>}{dir.domicilioBusqueda?<small>✓ Domicilio seleccionado</small>:<small>Seleccioná un domicilio para calcular el envío.</small>}{editarDomicilio?<DomicilioEditor value={dir} alternativo onCancel={()=>EditarDomicilio(false)} onSave={async(d,habitual)=>{if(habitual)await onGuardarDomicilio(d);D(d);Q(null);E('');EditarDomicilio(false)}}/>:<button type="button" disabled={ocupado} onClick={()=>EditarDomicilio(true)}>{dir.domicilioBusqueda?'Cambiar domicilio':'Buscar domicilio'}</button>}</section>}
 {metodo==='coordinar'&&<ContactosVendedores/>}
 <div className="envio-resultado" aria-live="polite">
 {!listo?<p>Buscá y seleccioná tu domicilio para calcular el envío. Si no aparece, podés coordinar con el vendedor.</p>:valida?<><strong>✓ {metodo==='envio'?'Envío calculado automáticamente':'Pedido para coordinar'}</strong>{metodo==='envio'&&<><div><span>Zona de entrega</span><strong>{q.municipio_envio || 'AMBA'}</strong></div><div><span>Distancia estimada</span><span>{(q.distancia_m/1000).toFixed(2)} km</span></div>{q.zona_envio==='promocion'&&minimoCotizado!==null&&(total>=minimoCotizado&&Number(q.precio)===0?<p className="envio-promocion"><strong>¡Tu compra tiene envío gratis!</strong></p>:total<minimoCotizado&&Number(q.precio)>0?<p className="envio-promocion">Te faltan <strong>{moneda(minimoCotizado-total)}</strong> para obtener envío gratis.</p>:null)}{q.zona_envio==='amba'&&<p>En esta zona el envío se calcula según la distancia.</p>}</>}<div><span>{metodo==='coordinar'?'Cargo de envío automático':'Costo de envío'}</span><strong>{metodo==='coordinar'?'No se aplica':Number(q.precio)===0?'Gratis':moneda(q.precio)}</strong></div></>:vencida?<><p>La cotización venció.</p><button type="button" onClick={()=>{Q(null);E('');reintentar(n=>n+1)}}>Actualizar cotización</button></>:err?.firma===firma&&!busy?<><p role="alert">{err.mensaje}</p><button type="button" onClick={()=>{E('');reintentar(n=>n+1)}}>Reintentar</button></>:<IndicadorCarga compacto texto={metodo==='coordinar'?'Preparando pedido…':'Calculando entrega…'}/>}
 </div></div><div className="envio-resumen"><div><span>Subtotal de productos</span><strong>{moneda(total)}</strong></div><div><span>{metodo==='coordinar'?'Envío a coordinar':'Envío'}</span><strong>{metodo==='coordinar'?'A acordar':valida?moneda(q.precio):'Pendiente'}</strong></div></div><p className="carrito-nota">
    Podés realizar tu compra las 24 horas.
    Coordinaremos la entrega de tu pedido
    una vez confirmado el pedido.
    No se realizará ningún cobro por ahora.
</p></>}
 </Modal>
}
