// Georef Datos Argentina: https://www.argentina.gob.ar/georef/normalizacion-de-direcciones
export const GEOREF_DIRECCIONES='https://apis.datos.gob.ar/georef/api/v2.0/direcciones'
export const PROVINCIAS=[['06','Buenos Aires'],['02','Ciudad Autónoma de Buenos Aires'],['10','Catamarca'],['22','Chaco'],['26','Chubut'],['14','Córdoba'],['18','Corrientes'],['30','Entre Ríos'],['34','Formosa'],['38','Jujuy'],['42','La Pampa'],['46','La Rioja'],['50','Mendoza'],['54','Misiones'],['58','Neuquén'],['62','Río Negro'],['66','Salta'],['70','San Juan'],['74','San Luis'],['78','Santa Cruz'],['82','Santa Fe'],['86','Santiago del Estero'],['94','Tierra del Fuego'],['90','Tucumán']]
const texto=(v,max,min=1)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max
const id=(v,max=20)=>typeof v==='string'&&new RegExp('^\\d{1,'+max+'}$').test(v)
export const numeroValido=v=>typeof v==='string'&&/^\d{1,6}$/.test(v)&&Number(v)>0
const provinciaValida=provincia=>PROVINCIAS.some(([id])=>id===provincia)
export function consultaValida(q){
 return Boolean(q && texto(q.calle,150,2) && numeroValido(q.numero) && provinciaValida(q.provincia) &&
   (q.provincia==='02' ? (q.departamento===''||texto(q.departamento,120)) : texto(q.departamento,120,2)))
}
export function seleccionValida(q){
 return Boolean(consultaValida(q) && id(q.calle_id) && (q.provincia==='02'?q.departamento===''||id(q.departamento):id(q.departamento)))
}
const puntoValido=(p)=>typeof p?.lat==='number'&&typeof p?.lon==='number'&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180

export function normalizarResultados(data,q){
 const lista=Array.isArray(data?.direcciones)?data.direcciones:[]
 const opciones=new Map()
 for(const r of lista){
  if(!r||!puntoValido(r.ubicacion)||!id(r.calle?.id)||!texto(r.calle?.nombre,150,2)||
     String(r.altura?.valor)!==String(Number(q.numero))||r.provincia?.id!==q.provincia||
     (r.provincia.id!=='02'&&(!id(r.departamento?.id)||!texto(r.departamento?.nombre,120)))||!texto(r.provincia?.nombre,120))continue
  const busqueda={calle:r.calle.nombre,numero:String(r.altura.valor),provincia:r.provincia.id,departamento:r.provincia.id==='02'?'':r.departamento.id,calle_id:r.calle.id}
  if(!seleccionValida(busqueda))continue
  const lugares=[r.localidad_censal?.nombre||r.localidad?.nombre,r.departamento?.nombre,r.provincia.nombre].filter(v=>texto(v,120))
  const direccion=[r.calle.nombre+' '+busqueda.numero,...new Set(lugares)].join(', ')
  if(direccion.length>500)continue
  const clave=JSON.stringify(busqueda)
  // Si la API devuelve dos coordenadas incompatibles para una identidad,
  // no elegir silenciosamente una de ellas.
  const candidata={clave,direccion,busqueda,ubicacion:[r.ubicacion.lat,r.ubicacion.lon]}
  if(opciones.has(clave)){
   const anterior=opciones.get(clave)
   if(anterior && (anterior.ubicacion[0]!==candidata.ubicacion[0]||anterior.ubicacion[1]!==candidata.ubicacion[1]))opciones.set(clave,null)
  }else opciones.set(clave,candidata)
 }
 return [...opciones.values()].filter(Boolean)
}
export async function buscarDirecciones(q,{fetcher=fetch,signal}={}){
 if(!consultaValida(q))throw Error('Completá la calle, altura, provincia y partido o departamento.')
 const url=new URL(GEOREF_DIRECCIONES)
 url.searchParams.set('direccion',q.calle.trim()+' '+Number(q.numero))
 url.searchParams.set('provincia',q.provincia)
 if(q.departamento)url.searchParams.set('departamento',q.departamento.trim())
 url.searchParams.set('max','8')
 url.searchParams.set('campos','completo')
 const r=await fetcher(url.toString(),{headers:{Accept:'application/json'},signal})
 if(!r.ok)throw Error('La búsqueda de direcciones no está disponible. Intentá nuevamente.')
 return normalizarResultados(await r.json(),q)
}
export async function resolverSeleccion(q,opciones={}){
 if(!seleccionValida(q))return null
 const resultados=await buscarDirecciones(q,opciones)
 // No confiar en latitud/longitud ni en nombres que mande el navegador.
 return resultados.find(r=>r.busqueda.calle_id===q.calle_id&&r.busqueda.departamento===q.departamento&&r.busqueda.provincia===q.provincia&&r.busqueda.numero===String(Number(q.numero)))??null
}
