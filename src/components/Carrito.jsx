import {useEffect,useState} from 'react'
import DomicilioEditor from './DomicilioEditor'
import {supabase} from '../services/supabase'
import { moneda, imagenUrl } from '../services/productoService'
import { normalizarMinimoEnvioGratis } from '../utils/envios'
export default function Carrito({usuario,onGuardarDomicilio,items,onCantidad,onCerrar,onComprar,ocupado,error}) {
 const total=items.reduce((s,p)=>s+Math.round(Number(p.precio)*100)*p.cantidad,0)/100
 const [metodo,M]=useState('envio'),[dir,D]=useState({direccion:usuario.direccion||'',referencias:usuario.referencias||''}),[q,Q]=useState(null),[busy,B]=useState(false),[err,E]=useState('')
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
 const [ubicacion,U]=useState(usuario.ubicacion),[mapa,Mapa]=useState(false)
 const firma=JSON.stringify([metodo,dir,total,ubicacion])
 const listo=items.length>0&&(metodo==='retiro'||(!!ubicacion&&!!dir.direccion.trim()&&!mapa))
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
   const [metodoActual,direccion,subtotalActual,punto]=JSON.parse(firma)
   const timer=setTimeout(async()=>{
     B(true);E('');Q(null)
     try{
       const {data,error}=await supabase.functions.invoke('cotizar-envio',{body:{metodo:metodoActual,...direccion,subtotal:subtotalActual,ubicacion:punto},signal:controller.signal})
       if(error){let msg=error.message;let codigo;try{const detalle=await error.context.json();msg=detalle.error||msg;codigo=detalle.codigo}catch{/* respuesta sin JSON */}if(activo&&codigo==='UBICACION_DESTINO')Mapa(true);throw Error(msg)}
       if(activo){
         setAhora(Date.now());Q({...data,firma})
         const minimo=normalizarMinimoEnvioGratis(data.gratis_desde)
         if(minimo!==null) setMinimoGratis(minimo)
       }
     }catch(e){if(activo)E({firma,mensaje:e.message})}finally{if(activo)B(false)}
   },800)
   return ()=>{activo=false;clearTimeout(timer);controller.abort()}
 },[firma,listo,intento,ocupado])
 const cambiarMetodo=v=>{Mapa(false);Q(null);E('');B(false);M(v)}
 const subtotal=items.reduce((s,p)=>s+(p.precioOriginal ?? p.precio)*p.cantidad,0)
 const ahorro=subtotal-total
 const cantidad=items.reduce((s,p)=>s+p.cantidad,0)
 return <div className="producto-modal-fondo"><section className="producto-modal carrito-modal" role="dialog" aria-modal="true" aria-label="Mi carrito">
 <header className="carrito-cabecera"><h2>Mi carrito</h2><button type="button" disabled={ocupado} onClick={onCerrar} aria-label="Cerrar carrito">×</button></header>
 <p className="carrito-secundario">{cantidad} unidades en tu carrito</p>
 {!items.length?<p>Tu carrito está vacío. ¡Elegí tus vegetales favoritos!</p>:items.map(p=><article className="carrito-item" key={p.id}>
 {p.imagen?<img className="carrito-foto" src={imagenUrl(p.imagen)} alt=""/>:<div className="carrito-foto carrito-placeholder" aria-hidden="true">🌿</div>}
 <div className="carrito-datos"><strong>{p.nombre}</strong><p>{p.corte} · {p.peso===1000?'1 kg':`${p.peso} g`}</p><small>{p.precioOriginal>p.precio && <del className="oferta-original">{moneda(p.precioOriginal)} </del>}{moneda(p.precio)} por unidad</small><div className="carrito-controles"><button type="button" disabled={ocupado} onClick={()=>onCantidad(p.id,p.cantidad-1)} aria-label={`Restar ${p.nombre}`}>−</button><span>{p.cantidad}</span><button type="button" disabled={ocupado||p.cantidad>=99} onClick={()=>onCantidad(p.id,p.cantidad+1)} aria-label={`Sumar ${p.nombre}`}>+</button></div></div>
 <div className="carrito-subtotal">{p.precioOriginal>p.precio && <del className="oferta-original">{moneda(p.precioOriginal*p.cantidad)}</del>}<strong>{moneda(p.precio*p.cantidad)}</strong><button type="button" className="carrito-quitar" disabled={ocupado} onClick={()=>onCantidad(p.id,0)} aria-label={`Quitar ${p.nombre}`}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button></div>
 </article>)}
 {!!items.length&&<>{ahorro>0.005 && <div className="carrito-resumen-oferta"><div><span>Subtotal sin descuentos</span><span>{moneda(subtotal)}</span></div><div className="oferta-ahorro"><span>Descuentos aplicados</span><strong>− {moneda(ahorro)}</strong></div></div>}<div className="envio-config envio-carrito">
 <label>Método de entrega<select disabled={ocupado} value={metodo} onChange={e=>cambiarMetodo(e.target.value)}><option value="envio">Envío a domicilio</option><option value="retiro">Retiro en el local</option></select></label>
 {metodo==='envio'&&<section className="envio-panel"><h3>Domicilio de entrega</h3><p className="envio-promocion"><strong>Envíos a todo el AMBA.</strong> {minimoVisible!==null?<> Envío gratis desde {moneda(minimoVisible)} únicamente en Avellaneda, Lanús y CABA.</>:<> Promoción de envío gratuito exclusiva para Avellaneda, Lanús y CABA. Consultá el mínimo vigente al cotizar.</>}</p>{dir.direccion&&<p>{dir.direccion}</p>}{dir.referencias&&<small>{dir.referencias}</small>}{ubicacion&&<small>✓ Ubicación confirmada</small>}{mapa?<DomicilioEditor value={{...dir,ubicacion}} alternativo onCancel={()=>Mapa(false)} onSave={async(d,habitual)=>{if(habitual)await onGuardarDomicilio(d);D({direccion:d.direccion,referencias:d.referencias});U(d.ubicacion);Q(null);E('');Mapa(false)}}/>:<button type="button" disabled={ocupado} onClick={()=>Mapa(true)}>{ubicacion?'Cambiar domicilio':'Seleccionar domicilio en el mapa'}</button>}</section>}
 <div className="envio-resultado" aria-live="polite">
 {!listo?<p>Confirmá tu domicilio en el mapa para calcular el envío.</p>:valida?<><strong>✓ {metodo==='envio'?'Envío calculado automáticamente':'Retiro disponible'}</strong>{metodo==='envio'&&<><div><span>Zona de entrega</span><strong>{q.municipio_envio || 'AMBA'}</strong></div><div><span>Distancia estimada</span><span>{(q.distancia_m/1000).toFixed(2)} km</span></div>{q.zona_envio==='promocion'&&minimoCotizado!==null&&(total>=minimoCotizado&&Number(q.precio)===0?<p className="envio-promocion"><strong>¡Tu compra tiene envío gratis!</strong></p>:total<minimoCotizado&&Number(q.precio)>0?<p className="envio-promocion">Te faltan <strong>{moneda(minimoCotizado-total)}</strong> para obtener envío gratis.</p>:null)}{q.zona_envio==='amba'&&<p>En esta zona el envío se calcula según la distancia.</p>}</>}<div><span>Costo de envío</span><strong>{Number(q.precio)===0?'Gratis':moneda(q.precio)}</strong></div></>:vencida?<><p>La cotización venció.</p><button type="button" onClick={()=>{Q(null);E('');reintentar(n=>n+1)}}>Actualizar cotización</button></>:err?.firma===firma&&!busy?<><p role="alert">{err.mensaje}</p><button type="button" onClick={()=>{E('');reintentar(n=>n+1)}}>Reintentar</button></>:<p>Calculando entrega…</p>}
 </div></div><div className="envio-resumen"><div><span>Subtotal de productos</span><strong>{moneda(total)}</strong></div><div><span>Envío</span><strong>{valida?moneda(q.precio):'Pendiente'}</strong></div></div><div className="carrito-total"><strong>{valida?'Total de la compra':'Subtotal de productos'}</strong><strong>{moneda(total+(valida?Number(q.precio):0))}</strong></div><p className="carrito-nota">
    Podés realizar tu compra las 24 horas.
    Coordinaremos la entrega o el retiro de tu pedido
    una vez confirmado el pedido.
    No se realizará ningún cobro por ahora.
</p></>}
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="carrito-botones">{!!items.length&&<button type="button" className="carrito-confirmar" disabled={ocupado||busy||!valida} onClick={()=>{if(Date.parse(q.vence)<=Date.now()){setAhora(Date.now());return}onComprar(q.id)}}>{ocupado?'Registrando pedido...':'Confirmar compra'}</button>}<button type="button" className="carrito-seguir" disabled={ocupado} onClick={onCerrar}>Seguir comprando</button></div>
 </section></div>
}
