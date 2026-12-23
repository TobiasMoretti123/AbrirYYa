export const MAX_PRESENTACIONES = 50
export const limitePresentacion = unidad => unidad === 'personas' ? 1000 : 1000000
export const unidadPresentacion = fila => fila?.unidad_presentacion ?? 'gramos'
export const valorPresentacion = fila => Number(fila?.valor_presentacion ?? fila?.peso)
export const clavePresentacion = fila => fila && valorPresentacion(fila)>0 ? `${unidadPresentacion(fila)}:${valorPresentacion(fila)}` : ''
export function etiquetaPresentacion(clave) {
  const [unidad, valor] = String(clave ?? '').split(':')
  if (!valor || !Number(valor)) return 'Sin presentación'
  return unidad === 'personas' ? `Para ${valor} ${Number(valor)===1?'persona':'personas'}` : Number(valor)===1000?'1 kg':`${valor} g`
}
export const compararPresentaciones = (a,b) => a.split(':')[0].localeCompare(b.split(':')[0]) || Number(a.split(':')[1])-Number(b.split(':')[1])
export const clavesPresentaciones = filas => [...new Set(filas.map(clavePresentacion).filter(Boolean))].sort(compararPresentaciones)
export const presentacionesActivas = filas => filas.filter(r=>r.activo!==false)
export const filasIniciales = (categoria,unidad) => (unidad==='personas'?[2,4]:categoria==='mix'?[250,500,1000]:[100,250,500,1000]).map(valor=>({valor,precio:''}))
export function presentacionesValidas(unidad, filas) {
  return ['gramos','personas'].includes(unidad) && Array.isArray(filas) && filas.length>=1 && filas.length<=MAX_PRESENTACIONES &&
    new Set(filas.map(f=>Number(f.valor))).size===filas.length &&
    filas.every(f=>Number.isInteger(Number(f.valor)) && Number(f.valor)>=1 && Number(f.valor)<=limitePresentacion(unidad) &&
      Number.isFinite(Number(f.precio)) && Number(f.precio)>=0.01 && Number(f.precio)<=99999999.99 && /^\d+(?:\.\d{1,2})?$/.test(String(f.precio)))
}
