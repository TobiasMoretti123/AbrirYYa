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
