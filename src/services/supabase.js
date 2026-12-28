import { createClient } from '@supabase/supabase-js'
import { esRetornoRecuperacion, urlRecuperacion } from '../utils/passwords'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY en .env.local')
}

// Capturar el retorno ANTES de que Auth procese y retire el hash del enlace.
// La URL sólo indica qué pantalla mostrar, no autoriza modificar contraseñas.
let recuperacion = { activa: esRetornoRecuperacion(window.location.href), usuarioId: null }
const observadores = new Set()
function publicar(nuevo) {
  recuperacion = nuevo
  observadores.forEach(fn => fn())
}
export const estadoRecuperacion = () => recuperacion
export function suscribirRecuperacion(fn) {
  observadores.add(fn)
  return () => observadores.delete(fn)
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// Se registra al crear el cliente, antes de montar React, para no perder el
// evento de recuperación. No realizar llamadas de red dentro de este callback.
supabase.auth.onAuthStateChange((evento, sesion) => {
  if (evento === 'PASSWORD_RECOVERY' && sesion?.user?.id) {
    window.history.replaceState(window.history.state, '', urlRecuperacion(window.location.href))
    publicar({ activa: true, usuarioId: sesion.user.id })
  } else if (recuperacion.activa && recuperacion.usuarioId &&
    (evento === 'SIGNED_OUT' || (sesion?.user?.id && sesion.user.id !== recuperacion.usuarioId))) {
    publicar({ activa: true, usuarioId: null })
  }
})

export function finalizarRecuperacion() {
  // Llamar solamente una vez cerrada la sesión temporal.
  const url = new URL(window.location.href)
  url.searchParams.delete('recuperar')
  url.hash = ''
  window.history.replaceState(window.history.state, '', url.toString())
  publicar({ activa: false, usuarioId: null })
}
