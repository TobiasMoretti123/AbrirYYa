import { createClient } from 'npm:@supabase/supabase-js@2'
import { celularArgentinoValido, domicilioValido } from '../_shared/perfiles.mjs'

const URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' }
const respuesta = (obj: unknown, status = 200) => new Response(JSON.stringify(obj), { status, headers })
const texto = (v: unknown) => typeof v === 'string' ? v.trim() : ''
const emailValido = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
const passwordValida = (v: string) => v.length >= 8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /[0-9]/.test(v) && /[^A-Za-z0-9]/.test(v)
const mensajeSeguro = (e: unknown) => {
  const error = e as { code?: string; message?: string; status?: number }
  const codigo = (error?.code ?? '').toLowerCase()
  const detalle = (error?.message ?? '').toLowerCase()
  if (['email_exists', 'user_already_exists'].includes(codigo) || /already registered|already exists|duplicate key|unique constraint/.test(detalle))
    return 'Ya existe una cuenta con ese correo. Revisá el email o utilizá otro.'
  if (codigo === 'weak_password' || /password should|password is too weak/.test(detalle))
    return 'La contraseña no cumple los requisitos de seguridad.'
  if (codigo === 'email_address_invalid') return 'Ingresá un correo electrónico válido.'
  if (codigo === 'user_not_found') return 'No encontramos ese usuario. Actualizá la lista.'
  if (error?.status === 429 || /rate limit|too many requests/.test(detalle))
    return 'Hubo demasiados intentos. Esperá unos minutos e intentá nuevamente.'
  return 'No pudimos completar la operación. Intentá nuevamente.'
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers })
  if (req.method !== 'POST') return respuesta({ error: 'Método no permitido' }, 405)
  try {
    const bearer = req.headers.get('Authorization') ?? ''
    if (!bearer.startsWith('Bearer ')) return respuesta({ error: 'Iniciá sesión nuevamente' }, 401)
    const token = bearer.slice(7)
    const admin = createClient(URL, SERVICE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
    const { data: { user }, error: authError } = await admin.auth.getUser(token)
    if (authError || !user) return respuesta({ error: 'Sesión inválida' }, 401)
    const { data: actor, error: roleError } = await admin.from('usuarios').select('es_administrador').eq('id', user.id).single()
    if (roleError || !actor?.es_administrador) return respuesta({ error: 'Solo un administrador puede realizar esta operación' }, 403)
    const body = await req.json()
    const accion = body?.accion
    if (accion === 'listar') {
      const { data, error } = await admin.from('usuarios').select('id,nombre,apellido,email,direccion,telefono,es_administrador,domicilio_busqueda,referencias').order('apellido').order('nombre')
      if (error) throw error
      return respuesta({ usuarios: data })
    }
    if (!['crear', 'modificar', 'eliminar'].includes(accion)) return respuesta({ error: 'Operación desconocida' }, 400)
    const id = texto(body?.id)
    if (accion === 'eliminar') {
      if (!id) return respuesta({ error: 'Falta el ID' }, 400)
      if (id === user.id) return respuesta({ error: 'No podés eliminar tu propia cuenta' }, 400)
      const { error } = await admin.auth.admin.deleteUser(id)
      if (error) throw error
      return respuesta({ ok: true })
    }
    const datos = body?.usuario ?? {}
    const nombre = texto(datos.nombre), apellido = texto(datos.apellido), email = texto(datos.email).toLowerCase()
    const direccion = texto(datos.direccion), telefono = texto(datos.telefono), password = typeof datos.password === 'string' ? datos.password : ''
    const es_administrador = datos.es_administrador === true
    if (nombre.length < 2 || nombre.length > 100 || apellido.length < 2 || apellido.length > 100 || !emailValido(email)) return respuesta({ error: 'Completá nombre, apellido y un email válido' }, 400)
    if (!es_administrador && (!celularArgentinoValido(telefono))) return respuesta({ error: 'El cliente requiere teléfono válido' }, 400)
    if (password && !passwordValida(password)) return respuesta({ error: 'La contraseña requiere 8 caracteres, mayúscula, minúscula, número y símbolo' }, 400)
    // Consultar los datos existentes antes de actualizar Auth. Los clientes
    // anteriores que no envían los nuevos campos conservan una selección intacta.
    let anterior = null
    if (accion === 'modificar') {
      if (!id) return respuesta({ error: 'Falta el ID' }, 400)
      if (id === user.id && !es_administrador) return respuesta({ error: 'No podés quitarte el rol administrador' }, 400)
      const { data, error } = await admin.from('usuarios').select('email,es_administrador,direccion,domicilio_busqueda,referencias').eq('id', id).single()
      if (error || !data) throw error ?? Error('Usuario no encontrado')
      anterior = data
      if (anterior.es_administrador && !es_administrador) {
        const { count, error: countError } = await admin.from('usuarios').select('id', { count: 'exact', head: true }).eq('es_administrador', true)
        if (countError) throw countError
        if ((count ?? 0) <= 1) return respuesta({ error: 'Debe existir al menos un administrador' }, 400)
      }
    }
    const mismaDireccion = Boolean(anterior && (anterior.direccion ?? '') === direccion)
    const busqueda = es_administrador ? null : Object.hasOwn(datos,'domicilio_busqueda') ? datos.domicilio_busqueda : mismaDireccion ? anterior!.domicilio_busqueda : null
    const referencias = es_administrador ? '' : Object.hasOwn(datos,'referencias') ? texto(datos.referencias) : mismaDireccion ? (anterior!.referencias ?? '') : ''
    if (!es_administrador && !domicilioValido(direccion,busqueda,referencias)) return respuesta({ error: 'Revisá los datos del domicilio.' }, 400)
    const perfil = { nombre, apellido, email, direccion: es_administrador ? null : (direccion || null), telefono: es_administrador ? null : telefono, es_administrador, domicilio_busqueda:busqueda, referencias:referencias||null }
    if (accion === 'crear') {
      if (!passwordValida(password)) return respuesta({ error: 'Ingresá una contraseña segura para crear el usuario' }, 400)
      // El trigger crea inicialmente un cliente. Estos valores temporales satisfacen su restricción.
      // Después se actualiza el perfil como administrador en la base de datos segura.
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { alta_abriryya: es_administrador ? 'administrador' : 'cliente' }, user_metadata: { nombre, apellido, direccion: perfil.direccion, telefono: es_administrador ? '__alta_admin__' : telefono, domicilio_busqueda:perfil.domicilio_busqueda, referencias:perfil.referencias } })
      if (error) throw error
      const { error: updateError } = await admin.from('usuarios').update(perfil).eq('id', data.user.id)
      if (updateError) {
        await admin.auth.admin.deleteUser(data.user.id)
        throw updateError
      }
      return respuesta({ ok: true })
    }
    // Primero se actualiza Auth; si falla, el perfil no cambia.
    const cambiosAuth: Record<string, unknown> = { ...(anterior?.email !== email ? {email,email_confirm:true} : {}), user_metadata: { nombre, apellido, direccion: perfil.direccion, telefono: perfil.telefono, domicilio_busqueda:perfil.domicilio_busqueda, referencias:perfil.referencias } }
    if (password) cambiosAuth.password = password
    const { error: authUpdateError } = await admin.auth.admin.updateUserById(id, cambiosAuth)
    if (authUpdateError) throw authUpdateError
    const { error: updateError } = await admin.from('usuarios').update({...perfil,...(es_administrador || anterior?.direccion !== perfil.direccion || JSON.stringify(anterior?.domicilio_busqueda) !== JSON.stringify(perfil.domicilio_busqueda) ? {latitud:null,longitud:null}: {})}).eq('id', id)
    if (updateError) throw updateError
    return respuesta({ ok: true })
  } catch (e) {
    console.error('Error ABM:', e)
    return respuesta({ error: mensajeSeguro(e) }, 400)
  }
})
