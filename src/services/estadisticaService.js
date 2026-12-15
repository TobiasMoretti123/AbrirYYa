import { supabase } from './supabase'
export async function cargarEstadisticas() {
  const { data, error } = await supabase.rpc('estadisticas_ventas')
  if (error) throw error
  return data
}
