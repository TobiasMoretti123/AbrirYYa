import { supabase } from './supabase'
import { emailValido, passwordValida } from '../utils/validaciones'
export async function obtenerPerfil(id) {
  const { data, error } = await supabase.from('usuarios').select('id, nombre, apellido, email, direccion, telefono, es_administrador, latitud, longitud, referencias, domicilio_busqueda').eq('id', id).single()
  if (error) throw error
  return data
}
export async function registrarCliente(datos) {
  if (!emailValido(datos.email)) throw new Error('Ingresá un email válido.')
  if (!passwordValida(datos.password)) throw new Error('La contraseña no cumple los requisitos de seguridad.')
  const { data, error } = await supabase.auth.signUp({
    email: datos.email.trim().toLowerCase(), password: datos.password,
    options: { data: { nombre: datos.nombre, apellido: datos.apellido, direccion: datos.direccion, domicilio_busqueda: datos.domicilioBusqueda ?? null, referencias: datos.referencias ?? null, telefono: datos.telefono } }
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

export async function actualizarPerfil(u) {
 const {error}=await supabase.rpc('actualizar_mi_perfil',{p_nombre:u.nombre,p_apellido:u.apellido,p_telefono:u.telefono,p_direccion:u.direccion??null,p_busqueda:u.domicilioBusqueda??null,p_referencias:u.referencias??null})
 if(error) throw error
 return obtenerPerfil(u.id)
}
