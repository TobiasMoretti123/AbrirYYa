import { supabase } from './supabase'
import { validarTarifas } from '../utils/tarifasEnvio'

function comprobarRespuesta(data) {
  if (!data || typeof data.version !== 'string' ||
      !/^[a-f0-9-]{36}$/i.test(data.version) ||
      [data.base,data.por_km,data.gratis_desde].some(v=>v==null))
    throw new Error('Configuración no disponible')
  return data
}

export async function obtenerTarifasEnvio() {
  const {data,error}=await supabase.rpc('obtener_tarifas_envio_admin')
  if(error) throw error
  return comprobarRespuesta(data)
}

export async function actualizarTarifasEnvio(form,version) {
  const tarifas=validarTarifas(form)
  if(!tarifas||!version)throw {code:'22023'}
  const {data,error}=await supabase.rpc('actualizar_tarifas_envio_admin',{
    p_base:tarifas.base,p_por_km:tarifas.por_km,
    p_gratis_desde:tarifas.gratis_desde,p_version:version
  })
  if(error)throw error
  return comprobarRespuesta(data)
}
