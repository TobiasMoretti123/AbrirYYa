import { clavePresentacion, compararPresentaciones, etiquetaPresentacion, unidadPresentacion } from './presentaciones.js'
import { normalizarBusqueda, fraccion } from './precios.js'

export const MAX_CANTIDAD = 99
export const MAX_VARIANTES = 200
export const etiquetaPesoTienda = peso => Number(peso) === 1000 ? '1 kg' : `${peso} g`
export const cantidadValida = cantidad => Number.isInteger(Number(cantidad)) && Number(cantidad) >= 1 && Number(cantidad) <= MAX_CANTIDAD

// Igual que round(base * (1 - descuento/100), 2) en PostgreSQL.
export function precioConDescuento(precio, descuento) {
  const base=Number(precio), porcentaje=Number(descuento)
  if (!Number.isFinite(base) || base<0 || !Number.isFinite(porcentaje) || porcentaje<0 || porcentaje>100) return NaN
  const [a,b]=fraccion(base), [c,d]=fraccion(porcentaje)
  const numerador=a*(100n*d-c), denominador=b*d
  const centavos=(2n*numerador+denominador)/(2n*denominador)
  return Number(centavos)/100
}

export function importeCantidad(precio, cantidad) {
  return Math.round(Number(precio) * 100) * Number(cantidad) / 100
}

export function subtotalCarrito(items) {
  return items.reduce((s, item) => s + Math.round(Number(item.precio) * 100) * item.cantidad, 0) / 100
}

// Una tarjeta por vegetal o mix; sólo presentaciones que se pueden vender.
export function agruparTienda(data, precioVigente) {
  if (!data) return []
  const vegetales = new Map(data.vegetales.filter(v => v.activo).map(v => [v.id, v]))
  const cortes = new Map(data.cortes.map(c => [c.id, c]))
  const precios = new Map(data.precios.map(r => [r.id, r]))
  const ofertas = new Map(data.ofertas.filter(o => o.activo).map(o => [o.producto_id, o]))
  const grupos = new Map()
  for (const p of data.productos) {
    const v = vegetales.get(p.vegetal_id), c = cortes.get(p.corte_id), r = precios.get(p.precio_id)
    if (!p.activo || !v || !c || !r || r.activo===false) continue
    const precio = precioVigente(data,p,r)
    if (!Number.isFinite(precio) || precio < 0) continue
    if (!grupos.has(v.id)) grupos.set(v.id,{vegetal:v,variantes:[]})
    grupos.get(v.id).variantes.push({p,v,c,r:{...r,base:Number(r.precio),descuento:Number(ofertas.get(p.id)?.descuento || 0),precio}})
  }
  return [...grupos.values()].sort((a,b)=>a.vegetal.nombre.localeCompare(b.vegetal.nombre,'es'))
}

export function filtrarTienda(grupos, busqueda, categoria = 'todos') {
  const texto = normalizarBusqueda(busqueda)
  return grupos.filter(({vegetal:v,variantes}) =>
    (categoria === 'todos' || (categoria === 'ofertas'
      ? variantes.some(x=>x.r.base>x.r.precio)
      : (v.categoria === 'mix' ? 'mix' : 'vegetal') === categoria)) &&
    normalizarBusqueda([v.nombre,v.ingredientes,v.categoria==='mix'?'Mezclas listas para cocinar mezcla':'',...variantes.map(x=>x.c.corte)].join(' ')).includes(texto)
  )
}

export function ordenarVariantes(variantes) {
  return [...variantes].sort((a,b)=>a.c.corte.localeCompare(b.c.corte,'es') || compararPresentaciones(clavePresentacion(a.r),clavePresentacion(b.r)))
}

export function varianteInicial(variantes, preferirOferta = false) {
  const ordenadas = ordenarVariantes(variantes)
  const elegibles = preferirOferta ? ordenadas.filter(v=>v.r.base>v.r.precio) : ordenadas
  const lista = elegibles.length ? elegibles : ordenadas
  return lista.find(v=>v.c.imagen) ?? lista[0]
}

export function varianteAlCambiarCorte(variantes, corte, peso) {
  const elegibles = ordenarVariantes(variantes.filter(v=>v.c.id===corte))
  return elegibles.find(v=>clavePresentacion(v.r)===(String(peso).includes(':')?peso:`gramos:${peso}`)) ?? elegibles[0]
}

// Construye o reemplaza una línea con la cantidad final indicada.
// La tienda utiliza agregarLineaCarrito; editar el carrito usa modificarCantidadCarrito.
export function guardarLineaCarrito(items, variante, cantidad) {
  if (!variante?.p?.id || !cantidadValida(cantidad) || !Number.isFinite(Number(variante.r?.precio)) || Number(variante.r.precio)<0) return items
  const id = variante.p.id
  const existe = items.some(p=>p.id===id)
  if (!existe && items.length >= MAX_VARIANTES) return items
  const linea = {id,nombre:variante.v.nombre,corte:variante.c.corte,peso:variante.r.peso,unidad_presentacion:variante.r.unidad_presentacion,valor_presentacion:variante.r.valor_presentacion,precio:Number(variante.r.precio),precioOriginal:Number(variante.r.base),imagen:variante.c.imagen,cantidad:Number(cantidad)}
  return existe ? items.map(p=>p.id===id?linea:p) : [...items,linea]
}

// Cantidad adicional disponible para una variante, respetando el límite del RPC.
export function cantidadRestanteCarrito(items,id) {
  const actual=items.find(p=>p.id===id)
  if(!actual) return items.length>=MAX_VARIANTES?0:MAX_CANTIDAD
  return Math.max(0,MAX_CANTIDAD-Number(actual.cantidad))
}

// Cada clic en Agregar suma las unidades pedidas a esa misma variante.
// Corte y presentación diferentes tienen IDs distintos y líneas separadas.
export function agregarLineaCarrito(items,variante,cantidad) {
  if(!variante?.p?.id || !cantidadValida(cantidad) || Number(cantidad)>cantidadRestanteCarrito(items,variante.p.id)) return items
  const anterior=items.find(p=>p.id===variante.p.id)
  return guardarLineaCarrito(items,variante,Number(anterior?.cantidad??0)+Number(cantidad))
}

// En el carrito, en cambio, el control representa la cantidad FINAL.
// No modifica ni inventa precios ni crea una variante que no exista.
export function modificarCantidadCarrito(items,id,cantidad) {
  if(!cantidadValida(cantidad)) return items
  const anterior=items.find(p=>p.id===id)
  if(!anterior || anterior.cantidad===Number(cantidad)) return items
  return items.map(p=>p.id===id?{...p,cantidad:Number(cantidad)}:p)
}

// Describir sólo las unidades que se acaban de agregar, no el acumulado.
export function avisoProductoAgregado(variante,cantidad){
  const unidades=Number(cantidad)
  const medida=etiquetaPresentacion(clavePresentacion(variante.r))
  const textoCantidad=`${unidades} ${unidades===1?'unidad':'unidades'}`
  const corte=variante.v.categoria==='mix'||variante.c.corte==='Mix'?'':variante.c.corte
  return {
    titulo:[variante.v.nombre,corte].filter(Boolean).join(' · '),
    detalle:unidadPresentacion(variante.r)==='personas'
      ? `${textoCantidad} · ${medida.toLowerCase()}${unidades>1?' c/u':''}`
      : `${textoCantidad} de ${medida}`
  }
}
