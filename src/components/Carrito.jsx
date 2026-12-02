import { moneda, imagenUrl } from '../services/productoService'
export default function Carrito({items,onCantidad,onCerrar,onComprar,ocupado,error}) {
 const total=items.reduce((s,p)=>s+p.precio*p.cantidad,0)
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
 {!!items.length&&<>{ahorro>0.005 && <div className="carrito-resumen-oferta"><div><span>Subtotal sin descuentos</span><span>{moneda(subtotal)}</span></div><div className="oferta-ahorro"><span>Descuentos aplicados</span><strong>− {moneda(ahorro)}</strong></div></div>}<div className="carrito-total"><strong>Total de la compra</strong><strong>{moneda(total)}</strong></div><p className="carrito-nota">Coordinaremos la entrega de tu pedido. No se realizará ningún cobro por ahora.</p></>}
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="carrito-botones">{!!items.length&&<button type="button" className="carrito-confirmar" disabled={ocupado} onClick={onComprar}>{ocupado?'Registrando pedido...':'Confirmar compra'}</button>}<button type="button" className="carrito-seguir" disabled={ocupado} onClick={onCerrar}>Seguir comprando</button></div>
 </section></div>
}
