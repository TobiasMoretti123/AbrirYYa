import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buscarDirecciones,consultaValida,normalizarResultados,resolverSeleccion,seleccionValida} from '../supabase/functions/_shared/direcciones.mjs'
import {etiquetaMetodoEntrega} from '../src/utils/envios.js'
import {VENDEDORES} from '../src/config/contactos.js'

// Datos ficticios. No son domicilios de clientes ni coordenadas verificadas.
const q={calle:'Calle de prueba',numero:'123',provincia:'06',departamento:'Avellaneda'}
const r={calle:{nombre:'CALLE DE PRUEBA',id:'0603500001234'},altura:{valor:123},provincia:{id:'06',nombre:'Buenos Aires'},departamento:{id:'06035',nombre:'Avellaneda'},localidad_censal:{nombre:'Localidad de prueba'},ubicacion:{lat:-34.65,lon:-58.38}}
const respuesta=(direcciones)=>async()=>({ok:true,json:async()=>({direcciones})})
test('consulta exige una provincia conocida, calle y número; CABA no requiere partido',()=>{
 assert.ok(consultaValida(q))
 assert.ok(consultaValida({...q,provincia:'02',departamento:''}))
 for(const cambio of [{calle:''},{calle:' '},{numero:'0'},{numero:'12.5'},{numero:'123x'},{provincia:'99'},{departamento:''}])
  assert.equal(consultaValida({...q,...cambio}),false)
})
test('búsqueda codifica parámetros y pide coincidencias completas de Georef',async()=>{
 let url
 const opciones=await buscarDirecciones(q,{fetcher:async u=>{url=new URL(u);return respuesta([r])()}})
 assert.equal(url.hostname,'apis.datos.gob.ar')
 assert.equal(url.searchParams.get('direccion'),'Calle de prueba 123')
 assert.equal(url.searchParams.get('provincia'),'06')
 assert.equal(url.searchParams.get('departamento'),'Avellaneda')
 assert.equal(url.searchParams.get('campos'),'completo')
 assert.equal(opciones.length,1)
 assert.match(opciones[0].direccion,/CALLE DE PRUEBA 123/)
 assert.ok(seleccionValida(opciones[0].busqueda))
})
test('no admite alturas diferentes, coordenadas ausentes o inválidas, ni provincia incorrecta',()=>{
 const datos=[{...r,altura:{valor:122}},{...r,ubicacion:null},{...r,ubicacion:{lat:100,lon:-58}},{...r,provincia:{id:'02',nombre:'CABA'}},r]
 assert.equal(normalizarResultados({direcciones:datos},q).length,1)
 assert.deepEqual(normalizarResultados({direcciones:null},q),[])
})
test('CABA admite domicilio sin partido o comuna cuando Georef no la devuelve',()=>{
 const caba={...r,provincia:{id:'02',nombre:'Ciudad Autónoma de Buenos Aires'},departamento:null}
 const opciones=normalizarResultados({direcciones:[caba]},{...q,provincia:'02',departamento:''})
 assert.equal(opciones.length,1)
 assert.ok(seleccionValida(opciones[0].busqueda))
 assert.equal(opciones[0].busqueda.departamento,'')
})
test('selección ambigua con coordenadas distintas no se acepta automáticamente',()=>{
 assert.deepEqual(normalizarResultados({direcciones:[r,{...r,ubicacion:{lat:-34.70,lon:-58.39}}]},q),[])
})
test('servidor vuelve a resolver selección exacta e ignora coordenadas y texto falsos del cliente',async()=>{
 const [seleccion]=normalizarResultados({direcciones:[r]},q)
 const encontrada=await resolverSeleccion({...seleccion.busqueda,lat:0,lon:0,direccion:'Otra dirección'},{fetcher:respuesta([r])})
 assert.deepEqual(encontrada.ubicacion,[-34.65,-58.38])
 assert.equal(encontrada.direccion,seleccion.direccion)
 assert.equal(await resolverSeleccion({...seleccion.busqueda,calle_id:'999'},{fetcher:respuesta([r])}),null)
 assert.equal(await resolverSeleccion({...seleccion.busqueda,departamento:'99999'},{fetcher:respuesta([r])}),null)
 assert.equal(await resolverSeleccion({...seleccion.busqueda,numero:'124'},{fetcher:respuesta([r])}),null)
 assert.equal(await resolverSeleccion(null,{fetcher:respuesta([r])}),null)
})
test('una caída de la API se informa y no crea una coincidencia ficticia',async()=>{
 await assert.rejects(buscarDirecciones(q,{fetcher:async()=>({ok:false})}),/no está disponible/)
})
test('contactos configurables; método anterior histórico y coordinación diferenciados',()=>{
 assert.ok(Array.isArray(VENDEDORES))
 for(const v of VENDEDORES){assert.ok(typeof v.nombre==='string'&&v.nombre.trim());assert.match(v.whatsapp,/^\d{8,15}$/)}
 assert.equal(etiquetaMetodoEntrega('coordinar'),'Coordinar con el vendedor')
 assert.equal(etiquetaMetodoEntrega('retiro'),'Retiro (pedido anterior)')
 assert.equal(etiquetaMetodoEntrega('envio'),'Envío a domicilio')
 assert.equal(etiquetaMetodoEntrega('anterior'),'No registrado')
})
test('migración conserva reglas previas, perfiles, privacidad y métodos históricos',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/022_DOMICILIOS_Y_COORDINACION.sql',import.meta.url),'utf8')
 assert.match(sql,/domicilio_busqueda jsonb/)
 assert.match(sql,/new\.raw_user_meta_data->'domicilio_busqueda'/)
 assert.match(sql,/where id=auth\.uid\(\) and es_administrador=false/)
 assert.match(sql,/revoke all on public\.config_envios from public,anon,authenticated/)
 assert.match(sql,/update public\.config_envios set retiro=false/)
 assert.match(sql,/check\(metodo in \('envio','retiro','coordinar'\)\)/)
 assert.match(sql,/when 'coordinar' then true else false/)
 assert.match(sql,/if p_metodo in \('coordinar','retiro'\) then return 0/)
 assert.match(sql,/p_zona='promocion' and round\(p_subtotal,2\)>=p_gratis_desde/)
 assert.doesNotMatch(sql,/drop table|delete from|truncate table/i)
})
