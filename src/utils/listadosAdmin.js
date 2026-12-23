import { normalizarBusqueda } from './precios.js'

export const PESOS_VEGETAL = [100, 250, 500, 1000]
export const PESOS_MIX = [250, 500, 1000]

export function pesosCategoria(categoria) {
  return categoria === 'mix' ? PESOS_MIX : PESOS_VEGETAL
}

export function categoriaProducto(producto) {
  return producto.categoria === 'mix' ? 'mix' : 'vegetal'
}

export function filtrarCatalogoAdmin(productos, busqueda, categoria = 'todos', estado = 'todos') {
  const texto = normalizarBusqueda(busqueda)
  return productos.filter(p =>
    (categoria === 'todos' || categoriaProducto(p) === categoria) &&
    (estado === 'todos' || Boolean(p.activo) === (estado === 'activo')) &&
    normalizarBusqueda(`${p.nombre ?? ''} ${p.ingredientes ?? ''}`).includes(texto)
  )
}

export function filtrarUsuariosAdmin(usuarios, busqueda, rol = 'todos') {
  const texto = normalizarBusqueda(busqueda)
  return usuarios.filter(u =>
    (rol === 'todos' || Boolean(u.es_administrador) === (rol === 'admin')) &&
    normalizarBusqueda([u.nombre, u.apellido, u.email, u.telefono, u.direccion,
      u.es_administrador ? 'administrador' : 'cliente'].join(' ')).includes(texto)
  )
}

export function preciosValidos(form) {
  return pesosCategoria(form.categoria).every(peso => {
    const precio = Number(form.precios[peso])
    return Number.isFinite(precio) && precio > 0
  })
}

export function datosProducto(form, cortes) {
  return {
    id: form.id, nombre: form.nombre.trim(), activo: form.activo,
    ...(form.categoria === 'mix' ? { ingredientes: form.ingredientes.trim() } : {}),
    cortes,
    precios: pesosCategoria(form.categoria).map(peso => ({
      peso, precio: Number(form.precios[peso])
    }))
  }
}

export function numeroPedido(pedido) {
  return pedido.numero_pedido == null ? 'Sin número' : `#${String(pedido.numero_pedido).padStart(6, '0')}`
}

export function filtrarPedidosAdmin(pedidos, busqueda, estado = 'Todos') {
  const texto = normalizarBusqueda(busqueda)
  return pedidos.filter(p =>
    (estado === 'Todos' || p.estado === estado) &&
    normalizarBusqueda([p.nombre, numeroPedido(p), p.numero_pedido, p.id, p.email].join(' ')).includes(texto)
  )
}

export function filtrarOfertasAdmin(ofertas, busqueda, estado = 'todos', peso = 'todos') {
  const texto = normalizarBusqueda(busqueda)
  return ofertas.filter(o =>
    (estado === 'todos' || Boolean(o.activo) === (estado === 'activa')) &&
    (peso === 'todos' || String(o.presentacion ?? o.peso) === String(peso)) &&
    normalizarBusqueda(o.nombre).includes(texto)
  )
}

// Usar los datos históricos del pedido, nunca los precios vigentes del catálogo.
export function resumenCompra(pedido) {
  const items = Array.isArray(pedido.pedido_detalles) ? pedido.pedido_detalles : []
  const subtotal = pedido.subtotal_productos != null
    ? Number(pedido.subtotal_productos)
    : Math.round(items.reduce((s, d) => s + Number(d.precio) * Number(d.cantidad), 0) * 100) / 100
  const envio = Number(pedido.costo_envio ?? 0)
  return { items, subtotal, envio, total: Number(pedido.total) }
}
