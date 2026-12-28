export const MAX_TARIFA = 9999999999.99

// Aceptar ambos separadores decimales, pero no notación científica ni
// separadores de miles. Convertir sólo tras verificar el texto.
export function importeTarifa(valor, minimo = 0) {
  if (typeof valor !== 'string' && typeof valor !== 'number') return null
  const texto = String(valor).trim().replace(',', '.')
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(texto)) return null
  const n = Number(texto)
  return Number.isFinite(n) && n >= minimo && n <= MAX_TARIFA ? n : null
}

export function validarTarifas(form) {
  const base = importeTarifa(form?.base)
  const por_km = importeTarifa(form?.por_km)
  const gratis_desde = importeTarifa(form?.gratis_desde, 0.01)
  if (base === null || por_km === null || gratis_desde === null || (base === 0 && por_km === 0)) return null
  return {base, por_km, gratis_desde}
}

export function mismosImportes(a,b) {
  return !!a && !!b && ['base','por_km','gratis_desde'].every(campo=>Number(a[campo])===Number(b[campo]))
}

export function ejemploTarifa10Km(tarifas) {
  // Sólo ilustrativo. El costo definitivo se calcula en el servidor.
  if (!tarifas) return null
  return (Math.round(tarifas.base*100)+10*Math.round(tarifas.por_km*100))/100
}

export function errorTarifas(error) {
  switch(error?.code) {
    case '40001': return 'Otro administrador modificó las tarifas. Recargá los valores antes de guardar.'
    case '42501': return 'No tenés permisos para gestionar las tarifas.'
    case '22023': return 'Revisá los importes ingresados.'
    case 'PGRST202': return 'La gestión de tarifas todavía no está habilitada en Supabase.'
    default: return 'No pudimos completar la operación. Revisá tu conexión y volvé a intentar.'
  }
}
