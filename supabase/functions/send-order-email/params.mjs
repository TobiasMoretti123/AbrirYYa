const moneda = new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:2})
const texto = (s) => String(s??'').replace(/[<>]/g,c=>c==='<'?'‹':'›').replace(/[\u0000-\u001f\u007f]/g,' ').trim()
const centavos = v=>{
  if (v===null || v===undefined || v==='')throw Error('importe_invalido')
  const n=Number(v)
  if (!Number.isFinite(n)||n<0||!Number.isSafeInteger(Math.round(n*100)))throw Error('importe_invalido')
  return Math.round(n*100)
}
const monto = c=>moneda.format(c/100)
export function prepararPedido(p) {
  if(!p || !Array.isArray(p.pedido_detalles)||p.pedido_detalles.length<1||p.pedido_detalles.length>200)
    throw Error('detalle_invalido')
  if(typeof p.email!=='string'||p.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email))throw Error('destinatario_invalido')
  if(!['envio','retiro','coordinar'].includes(p.metodo_entrega))throw Error('metodo_invalido')
  const numero=String(p.numero_pedido??'')
  if(!/^\d+$/.test(numero))throw Error('numero_invalido')
  let suma=0
  const items=p.pedido_detalles.map(d=>{
    const q=Number(d.cantidad), valor=Number(d.valor_presentacion??d.peso)
    if(!Number.isSafeInteger(q)||q<1||q>99||!Number.isSafeInteger(valor)||valor<1)throw Error('detalle_invalido')
    if(!['gramos','personas'].includes(d.unidad_presentacion)||!texto(d.nombre))throw Error('detalle_invalido')
    const presentacion=d.unidad_presentacion==='personas'
      ? 'Para '+valor+(valor===1?' persona':' personas')
      : valor===1000?'1 kg':valor+' g'
    const corte=texto(d.corte)
    const total=centavos(d.precio)*q
    if(!Number.isSafeInteger(total)||total<1)throw Error('importe_invalido')
    suma+=total
    return {name:texto(d.nombre),quantity:q,description:[presentacion,corte].filter(Boolean).join(' · '),total:monto(total)}
  })
  const subtotal=centavos(p.subtotal_productos), envio=centavos(p.costo_envio), total=centavos(p.total)
  if(suma!==subtotal||subtotal+envio!==total)throw Error('totales_inconsistentes')
  const coordinar=p.metodo_entrega==='coordinar', retiro=p.metodo_entrega==='retiro'
  if((coordinar||retiro)&&envio!==0)throw Error('totales_inconsistentes')
  return {
    to:p.email,
    params:{
      order_number:numero.padStart(6,'0'),
      customer_name:texto(p.nombre)||'cliente',
      items,
      subtotal:monto(subtotal),
      shipping:coordinar?'A coordinar':retiro?'Retiro sin costo':envio===0?'Gratis':monto(envio),
      total_label:coordinar?'Total de productos (sin envío)':'Total del pedido',
      total:monto(total),
      delivery_message:coordinar
        ? 'Nos pondremos en contacto para coordinar la entrega y confirmar su costo.'
        : retiro?'Nos pondremos en contacto para coordinar el retiro de tu pedido.'
        :'Nos pondremos en contacto para coordinar la entrega de tu pedido.'
    }
  }
}
export function resultadoBrevo(status,intentos) {
  if(status>=200&&status<300)return {estado:'enviado',ultimo_error:null}
  if(status===429&&intentos<3)return {estado:'pendiente',ultimo_error:'brevo_429'}
  return {estado:'revision',ultimo_error:'brevo_'+status}
}
// El hash fija la longitud; la comparación no retorna anticipadamente por byte.
export async function secretoIgual(a,b) {
  if(typeof a!=='string'||typeof b!=='string'||!a||b.length<32||a.length>512)return false
  const cod=new TextEncoder()
  const [x,y]=await Promise.all([crypto.subtle.digest('SHA-256',cod.encode(a)),crypto.subtle.digest('SHA-256',cod.encode(b))])
  let diferencia=0
  const xa=new Uint8Array(x),ya=new Uint8Array(y)
  for(let i=0;i<xa.length;i++)diferencia|=xa[i]^ya[i]
  return diferencia===0
}
