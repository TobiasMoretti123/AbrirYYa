import { supabase, estadoRecuperacion } from './supabase'
import { crearServicioPassword } from '../utils/passwordFlow'

export const {solicitarRecuperacion,cambiarPassword,restablecerPassword,cerrarSesionPassword} =
  crearServicioPassword(supabase.auth, estadoRecuperacion, ()=>window.location.href)
