export const REDONDEOS = [1, 10, 50, 100, 500]
export const normalizarBusqueda = texto => String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export const etiquetaPeso = peso => Number(peso) === 1000 ? '1 kg' : `${peso} g`

export function filtrarProductos(productos, busqueda, categoria, soloSeleccionados, ids) {
  const texto = normalizarBusqueda(busqueda)
  const seleccion = new Set(ids)
  return productos.filter(p =>
    (categoria === 'todos' || p.categoria === categoria) &&
    (!soloSeleccionados || seleccion.has(p.id)) &&
    normalizarBusqueda(p.nombre).includes(texto)
  )
}

// Al seleccionar/deseleccionar las filas visibles no se toca la selección oculta.
export function cambiarSeleccion(ids, visibles, marcar) {
  const seleccion = new Set(ids)
  for (const id of visibles) marcar ? seleccion.add(id) : seleccion.delete(id)
  return [...seleccion]
}

// Usamos la representación decimal enviada a PostgreSQL para evitar errores
// de punto flotante cuando un precio cae exactamente en el medio del redondeo.
export function fraccion(n) {
  const [mantisa, exponente = '0'] = String(n).toLowerCase().split('e')
  const [entero, decimal = ''] = mantisa.split('.')
  const escala = decimal.length - Number(exponente)
  let numerador = BigInt(entero + decimal)
  if (escala < 0) numerador *= 10n ** BigInt(-escala)
  return [numerador, 10n ** BigInt(Math.max(escala, 0))]
}

export function calcularPrecioNuevo(precio, tipo, valor, redondeo) {
  const p = Number(precio), v = Number(valor), r = Number(redondeo)
  if (String(valor).trim() === '' || !Number.isFinite(p) || !Number.isFinite(v) ||
      !REDONDEOS.includes(r) || !['porcentaje', 'importe'].includes(tipo)) return null
  const [a, b] = fraccion(p), [c, d] = fraccion(v)
  const numerador = tipo === 'porcentaje' ? a * (100n * d + c) : a * d + c * b
  const denominador = (tipo === 'porcentaje' ? b * d * 100n : b * d) * BigInt(r)
  // round(numeric) de PostgreSQL redondea los empates alejándose de cero.
  const abs = numerador < 0n ? -numerador : numerador
  const unidades = (2n * abs + denominador) / (2n * denominador)
  const resultado = Number((numerador < 0n ? -unidades : unidades) * BigInt(r))
  return Number.isSafeInteger(resultado) ? resultado : null
}

export function crearPlanActualizacion(precios, ids, tipo, valor, redondeo) {
  const seleccion = new Set(ids)
  const filas = precios.filter(p => seleccion.has(p.vegetal_id) && p.activo!==false).map(p => ({
    ...p, nuevo: calcularPrecioNuevo(p.precio, tipo, valor, redondeo)
  }))
  const productos = [...new Set(filas.map(p => p.vegetal_id))]
  const invalidas = filas.filter(p => p.nuevo === null || p.nuevo <= 0 || p.nuevo > 99999999.99)
  let error = ''
  if (filas.length) {
    if (String(valor).trim() === '' || !Number.isFinite(Number(valor)) || Number(valor) === 0) error = 'Ingresá una variación distinta de cero.'
    else if (invalidas.length) error = 'La variación o el redondeo dejan precios inválidos. Revisá todas las presentaciones seleccionadas.'
  }
  const valido = filas.length > 0 && !error
  return {
    filas, productos, invalidas, error, valido,
    // Jamás filtrar esta instantánea por buscador, categoría o peso visible.
    parametros: valido ? {
      p_ids: productos,
      p_porcentaje: tipo === 'porcentaje' ? Number(valor) : 0,
      p_importe: tipo === 'importe' ? Number(valor) : 0,
      p_redondeo: Number(redondeo),
      p_esperados: Object.fromEntries(filas.map(p => [p.id, Number(p.precio)]))
    } : null
  }
}
