import { seleccionValida } from './direcciones.mjs'

export const celularArgentinoValido = v => typeof v==='string' && /^\+549(?:11\d{8}|[23]\d{9})$/.test(v)
export function domicilioValido(direccion, busqueda, referencias, obligatorio=false){
 if(typeof direccion!=='string'||direccion.length>500||typeof referencias!=='string'||referencias.length>300)return false
 if(!direccion.trim())return !obligatorio&&busqueda==null&&!referencias.trim()
 if(busqueda==null)return true // Dirección para coordinar; sin cotización automática.
 const claves=['calle','numero','provincia','departamento','calle_id']
 return typeof busqueda==='object'&&!Array.isArray(busqueda)&&Object.keys(busqueda).length===claves.length&&claves.every(k=>Object.hasOwn(busqueda,k))&&seleccionValida(busqueda)
}
