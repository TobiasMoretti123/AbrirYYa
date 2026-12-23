import { supabase } from './supabase'
import { precioConDescuento } from '../utils/tienda'
export async function resultado(peticion) { const {data,error}=await peticion; if(error) throw error; return data }
export async function cargarCatalogo(){
 const [vegetales,cortes,precios,productos,ofertas]=await Promise.all(['vegetales','vegetal_cortes','vegetal_precios','productos','ofertas'].map(t=>resultado(supabase.from(t).select('*'))))
 return {vegetales:vegetales.sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')),cortes,precios,productos,ofertas}
}
export async function guardar(tabla,datos,id){return resultado(id?supabase.from(tabla).update(datos).eq('id',id).select().single():supabase.from(tabla).insert(datos).select().single())}
export async function borrar(tabla,id){return resultado(supabase.from(tabla).delete().eq('id',id).select().single())}
export async function subirImagen(file){
 const tipos={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}
 if(!tipos[file.type]||file.size>5242880) throw new Error('Elegí una imagen JPG, PNG o WebP de hasta 5 MB.')
 const ruta=`${crypto.randomUUID()}.${tipos[file.type]}`
 await resultado(supabase.storage.from('productos').upload(ruta,file))
 return ruta
}
export function imagenUrl(ruta){return ruta?supabase.storage.from('productos').getPublicUrl(ruta).data.publicUrl:null}
export const moneda=n=>Number(n).toLocaleString('es-AR',{style:'currency',currency:'ARS'})


export async function guardarProductoCompleto(producto) {
  return resultado(
    supabase.rpc('guardar_producto', {
      p_id: producto.id || null,
      p_nombre: producto.nombre.trim(),
      p_activo: producto.activo,
      p_cortes: producto.cortes,
      p_precios: producto.precios
    })
  )
}

export async function desactivarProducto(id) {
  return guardar(
    'vegetales',
    { activo: false },
    id
  )
}

export function precioVigente(data,p,r){const o=data.ofertas.find(o=>o.producto_id===p.id&&o.activo);return o?precioConDescuento(r.precio,o.descuento):Number(r.precio)}

export async function guardarMixCompleto(mix) {
  return resultado(supabase.rpc('guardar_mix', {
    p_id: mix.id || null,
    p_nombre: mix.nombre.trim(),
    p_activo: mix.activo,
    p_ingredientes: mix.ingredientes,
    p_cortes: mix.cortes,
    p_precios: mix.precios
  }))
}
