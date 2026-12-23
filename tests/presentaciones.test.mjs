import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clavePresentacion,etiquetaPresentacion,clavesPresentaciones,presentacionesValidas,filasIniciales, presentacionesActivas} from '../src/utils/presentaciones.js'
import {crearPlanActualizacion} from '../src/utils/precios.js'
import {agruparTienda,guardarLineaCarrito,subtotalCarrito,precioConDescuento,varianteAlCambiarCorte} from '../src/utils/tienda.js'
import {filtrarOfertasAdmin} from '../src/utils/listadosAdmin.js'
import {readFileSync} from 'node:fs'

const para=(valor,precio,id='p'+valor)=>({id,vegetal_id:'m',peso:null,unidad_presentacion:'personas',valor_presentacion:valor,precio,activo:true})
const dos=para(2,4500), cuatro=para(4,8000)
const antiguo={id:'r',vegetal_id:'m',peso:250,precio:4500,activo:false}
test('las presentaciones iniciales son sugerencias y no un límite de tamaños',()=>{
 assert.deepEqual(filasIniciales('mix','personas').map(p=>p.valor),[2,4])
 assert.deepEqual(filasIniciales('mix','gramos').map(p=>p.valor),[250,500,1000])
 assert.equal(presentacionesValidas('personas',[{valor:1,precio:3000}]),true)
 assert.equal(presentacionesValidas('personas',[2,4,6,12].map(valor=>({valor,precio:1234.56}))),true)
 assert.equal(presentacionesValidas('gramos',[{valor:750,precio:'3500.50'}]),true)
})
test('rechaza cantidades o precios inválidos, duplicados y opciones vacías',()=>{
 for(const valor of ['',0,-2,2.5,1001,Infinity]) assert.equal(presentacionesValidas('personas',[{valor,precio:10}]),false)
 for(const precio of ['',0,-1,0.001,100000000,Infinity]) assert.equal(presentacionesValidas('personas',[{valor:2,precio}]),false)
 assert.equal(presentacionesValidas('personas',[{valor:2,precio:1},{valor:'2',precio:2}]),false)
 assert.equal(presentacionesValidas('personas',[]),false)
 assert.equal(presentacionesValidas('personas',Array.from({length:51},(_,i)=>({valor:i+1,precio:1}))),false)
})
test('el peso y las personas no se confunden; los pedidos históricos conservan sus etiquetas',()=>{
 assert.equal(clavePresentacion({peso:2}),'gramos:2')
 assert.equal(clavePresentacion(dos),'personas:2')
 assert.equal(etiquetaPresentacion(clavePresentacion(dos)),'Para 2 personas')
 assert.equal(etiquetaPresentacion(clavePresentacion({peso:1000})),'1 kg')
 assert.equal(etiquetaPresentacion(clavePresentacion({peso:250})),'250 g')
 assert.deepEqual(clavesPresentaciones([cuatro,dos,{peso:2},{peso:500}]),['gramos:2','gramos:500','personas:2','personas:4'])
})
test('una tarta mantiene su categoría mix; eligir por personas y aplicar oferta al subtotal',()=>{
 const data={vegetales:[{id:'m',nombre:'Tarta',categoria:'mix',activo:true}],cortes:[{id:'c',corte:'Mix'}],
 precios:[dos,cuatro,antiguo],productos:[dos,cuatro,antiguo].map(r=>({id:r.id,vegetal_id:'m',corte_id:'c',precio_id:r.id,activo:true})),
 ofertas:[{producto_id:cuatro.id,activo:true,descuento:10}]}
 const [g]=agruparTienda(data,(d,p,r)=>precioConDescuento(r.precio,d.ofertas.find(o=>o.producto_id===p.id)?.descuento??0))
 assert.equal(g.vegetal.categoria,'mix')
 assert.equal(g.variantes.length,2)
 const v=varianteAlCambiarCorte(g.variantes,'c','personas:4')
 const items=guardarLineaCarrito([],v,3)
 assert.equal(items[0].peso,null)
 assert.equal(items[0].valor_presentacion,4)
 assert.equal(items[0].unidad_presentacion,'personas')
 assert.equal(subtotalCarrito(items),21600)
 assert.equal(etiquetaPresentacion(clavePresentacion(items[0])),'Para 4 personas')
})
test('actualización masiva sólo incluye presentaciones vigentes y conserva selección',()=>{
 const plan=crearPlanActualizacion([dos,cuatro,antiguo],['m'],'porcentaje',10,1)
 assert.deepEqual(presentacionesActivas([dos,cuatro,antiguo]),[dos,cuatro])
 assert.equal(plan.valido,true)
 assert.deepEqual(plan.parametros.p_esperados,{p2:4500,p4:8000})
 assert.deepEqual(plan.filas.map(r=>r.nuevo),[4950,8800])
})
test('filtro de ofertas por presentación distingue 2 gramos de 2 personas',()=>{
 const ofertas=[{nombre:'A',presentacion:'gramos:2',activo:true},{nombre:'B',presentacion:'personas:2',activo:true}]
 assert.deepEqual(filtrarOfertasAdmin(ofertas,'','todos','personas:2').map(o=>o.nombre),['B'])
})
test('migración conserva la fórmula de envíos y obtiene presentación desde catálogo, no desde el cliente',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/021_PRESENTACIONES_FLEXIBLES.sql',import.meta.url),'utf8')
 assert.match(sql,/begin;[\s\S]+commit;/)
 assert.match(sql,/valor_presentacion=peso/)
 assert.match(sql,/peso is null and valor_presentacion between 1 and 1000/)
 assert.match(sql,/unique \(vegetal_id,unidad_presentacion,valor_presentacion\)/)
 assert.match(sql,/if not coalesce\(public.es_admin\(\),false\)/)
 assert.match(sql,/p\.activo and v\.activo and r\.activo/)
 assert.match(sql,/'unidad_presentacion',x\.unidad_presentacion,'valor_presentacion',x\.valor_presentacion/)
 assert.match(sql,/public\.calcular_costo_envio_amba\(cot\.metodo,cot\.zona_envio,t,cfg\.base,cfg\.por_km,cot\.distancia_m,cfg\.gratis_desde\)/)
 assert.match(sql,/on conflict\(corte_id,precio_id\) do update set activo=true/)
 assert.doesNotMatch(sql,/delete from public\.(productos|vegetal_precios|pedido_detalles)/i)
})
