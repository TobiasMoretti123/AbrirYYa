import { normalizarBusqueda } from './precios.js'
import { agruparTienda, varianteInicial } from './tienda.js'

const destacados = ['Acelga', 'Ajo', 'Apio', 'Batata', 'Berenjena', 'Brócoli', 'Cebolla', 'Cebolla de verdeo', 'Zapallo']
const LIMITE_INICIO = 8
const soloFoto = ({ id, nombre, imagen }) => ({ id, nombre, imagen })

// Una foto real por producto disponible, excluyendo presentaciones inactivas.
function fotosCatalogo(data, precioVigente) {
  return agruparTienda(data, precioVigente)
    .map(({ vegetal, variantes }) => {
      const foto = varianteInicial(variantes)?.c.imagen
      return { id: vegetal.id, nombre: vegetal.nombre, imagen: foto, categoria: vegetal.categoria }
    })
    .filter(p => p.imagen)
}

function ordenarInicio(fotos) {
  const prioridad = new Map(destacados.map((nombre, i) => [normalizarBusqueda(nombre), i]))
  return [...fotos].sort((a,b) =>
    (prioridad.get(normalizarBusqueda(a.nombre)) ?? Infinity) -
    (prioridad.get(normalizarBusqueda(b.nombre)) ?? Infinity) ||
    a.nombre.localeCompare(b.nombre, 'es'))
}

// Conserva la colección habitual de Inicio.
export function productosCarrusel(data, precioVigente, limite = LIMITE_INICIO) {
  return ordenarInicio(fotosCatalogo(data, precioVigente)).slice(0, limite).map(soloFoto)
}

// Sobre nosotras usa una selección complementaria, intercalando mezclas y vegetales.
export function productosCarruselSobreNosotras(data, precioVigente, limite = 8) {
  const fotos = fotosCatalogo(data, precioVigente)
  const inicio = ordenarInicio(fotos).slice(0, LIMITE_INICIO)
  const idsInicio = new Set(inicio.map(p => p.id))
  const imagenesUsadas = new Set(inicio.map(p => p.imagen))
  const restantes = fotos.filter(p => !idsInicio.has(p.id) && !imagenesUsadas.has(p.imagen))
  const mezclas = restantes.filter(p => p.categoria === 'mix')
  const vegetales = restantes.filter(p => p.categoria !== 'mix')
  const salida = []
  for (let i = 0; i < Math.max(mezclas.length, vegetales.length) && salida.length < limite; i++) {
    for (const p of [mezclas[i], vegetales[i]]) {
      if (!p || imagenesUsadas.has(p.imagen) || salida.length >= limite) continue
      salida.push(soloFoto(p))
      imagenesUsadas.add(p.imagen)
    }
  }
  return salida
}
