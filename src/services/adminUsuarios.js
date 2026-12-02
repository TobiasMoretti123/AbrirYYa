import { supabase } from './supabase'

export async function operarUsuarios(accion, datos = {}) {
  const { data: sesion, error: errorSesion } = await supabase.auth.getSession()
  if (errorSesion || !sesion.session) throw new Error('Tu sesión expiró. Volvé a iniciar sesión.')
  const { data, error } = await supabase.functions.invoke('admin-usuarios', {
    body: { accion, ...datos },
  })
  if (error) {
    let mensaje = error.message
    try {
      const cuerpo = await error.context?.json()
      mensaje = cuerpo?.error || mensaje
    } catch { /* Puede ser un error de red. */ }
    throw new Error(mensaje)
  }
  if (data?.error) throw new Error(data.error)
  return data
}
