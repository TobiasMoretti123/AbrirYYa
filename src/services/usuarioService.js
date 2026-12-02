import { supabase } from './supabase'
import { emailValido, passwordValida } from '../utils/validaciones'
export async function obtenerPerfil(id) {
  const { data, error } = await supabase.from('usuarios').select('id, nombre, apellido, email, direccion, telefono, es_administrador').eq('id', id).single()
  if (error) throw error
  return data
}
export async function registrarCliente(datos) {
  if (!emailValido(datos.email)) throw new Error('Ingresá un email válido.')
  if (!passwordValida(datos.password)) throw new Error('La contraseña no cumple los requisitos de seguridad.')
  const { data, error } = await supabase.auth.signUp({
    email: datos.email.trim().toLowerCase(), password: datos.password,
    options: { data: { nombre: datos.nombre, apellido: datos.apellido, direccion: datos.direccion, telefono: datos.telefono } }
  })
  if (error) throw error
  return data
}
export async function iniciarSesion(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
  if (error) throw error
  return data
}
export async function cerrarSesion() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}
