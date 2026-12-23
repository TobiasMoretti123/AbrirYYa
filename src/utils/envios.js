// El importe vigente viene de Supabase, no de un valor fijo en React.
export function normalizarMinimoEnvioGratis(valor) {
  if (typeof valor !== 'number' && typeof valor !== 'string') return null
  if (typeof valor === 'string' && !valor.trim()) return null
  const importe = Number(valor)
  return Number.isFinite(importe) && importe > 0 && importe <= 9999999999.99
    ? importe : null
}

export function etiquetaMetodoEntrega(metodo) {
  switch (metodo) {
    case 'envio': return 'Envío a domicilio'
    case 'coordinar': return 'Coordinar con el vendedor'
    case 'retiro': return 'Retiro (pedido anterior)'
    default: return 'No registrado'
  }
}
