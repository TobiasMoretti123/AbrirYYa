import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agruparTienda,filtrarTienda,varianteInicial,varianteAlCambiarCorte,guardarLineaCarrito,importeCantidad,subtotalCarrito,cantidadValida,precioConDescuento } from '../src/utils/tienda.js'

const data={
 vegetales:[{id:'v',nombre:'Morrón',categoria:'vegetal',activo:true},{id:'m',nombre:'Mix Sopa',categoria:'mix',ingredientes:'Zapallo y cebolla',activo:true},{id:'x',nombre:'Inactivo',activo:false}],
 cortes:[{id:'c',corte:'Cubo',imagen:'cubo.webp'},{id:'j',corte:'Juliana',imagen:null},{id:'m',corte:'Mix',imagen:'mix.webp'},{id:'x',corte:'Picado'}],
 precios:[{id:'r1',peso:250,precio:1000.25},{id:'r2',peso:500,precio:2000},{id:'r3',peso:1000,precio:4000}],
 productos:[
  {id:'v1',vegetal_id:'v',corte_id:'c',precio_id:'r1',activo:true},
  {id:'v2',vegetal_id:'v',corte_id:'c',precio_id:'r2',activo:true},
  {id:'v3',vegetal_id:'v',corte_id:'j',precio_id:'r2',activo:true},
  {id:'v4',vegetal_id:'v',corte_id:'j',precio_id:'r3',activo:false},
  {id:'m1',vegetal_id:'m',corte_id:'m',precio_id:'r2',activo:true},
  {id:'x1',vegetal_id:'x',corte_id:'x',precio_id:'r1',activo:true}
 ],
 ofertas:[{producto_id:'v2',activo:true,descuento:10},{producto_id:'m1',activo:false,descuento:20}]
}
const precioVigente=(catalogo,p,r)=>{
 const o=catalogo.ofertas.find(o=>o.activo&&o.producto_id===p.id)
 return o?precioConDescuento(r.precio,o.descuento):r.precio
}
const grupos=agruparTienda(data,precioVigente)
const morron=grupos.find(g=>g.vegetal.id==='v')
test('catálogo unificado agrupa por producto y excluye inactivos',()=>{
 assert.equal(grupos.length,2)
 assert.deepEqual(morron.variantes.map(v=>v.p.id),['v1','v2','v3'])
 assert.equal(grupos.find(g=>g.vegetal.id==='m').variantes[0].r.precio,2000)
})
test('buscador sin tildes, ingredientes, categorías y ofertas vigentes',()=>{
 assert.deepEqual(filtrarTienda(grupos,'MORRON').map(g=>g.vegetal.id),['v'])
 assert.deepEqual(filtrarTienda(grupos,'zapallo','mix').map(g=>g.vegetal.id),['m'])
 assert.deepEqual(filtrarTienda(grupos,'','ofertas').map(g=>g.vegetal.id),['v'])
 assert.equal(filtrarTienda(grupos,'morrón','mix').length,0)
})
test('selección inicial disponible, con imagen y con oferta si se solicita',()=>{
 assert.equal(varianteInicial(morron.variantes).p.id,'v1')
 assert.equal(varianteInicial(morron.variantes,true).p.id,'v2')
})
test('al cambiar corte conserva peso si existe y en otro caso elige el disponible',()=>{
 assert.equal(varianteAlCambiarCorte(morron.variantes,'j',500).p.id,'v3')
 assert.equal(varianteAlCambiarCorte(morron.variantes,'j',250).r.peso,500)
})
test('cantidad y total con centavos y descuentos',()=>{
 assert.equal(importeCantidad(1000.25,3),3000.75)
 assert.equal(importeCantidad(morron.variantes[1].r.precio,2),3600)
 assert.equal(subtotalCarrito([{precio:1000.25,cantidad:3},{precio:1800,cantidad:2}]),6600.75)
})
test('agregar y actualizar cantidad exacta sin duplicar la misma presentación',()=>{
 const v=morron.variantes[0]
 const items=guardarLineaCarrito([],v,3)
 assert.equal(items[0].cantidad,3)
 const actualizado=guardarLineaCarrito(items,v,5)
 assert.equal(actualizado.length,1)
 assert.equal(actualizado[0].cantidad,5)
 assert.equal(items[0].cantidad,3)
 const otroPeso=guardarLineaCarrito(actualizado,morron.variantes[1],2)
 assert.equal(otroPeso.length,2)
 assert.equal(subtotalCarrito(otroPeso),8601.25)
})
test('cantidades inválidas no modifican el carrito ni mutan otras líneas',()=>{
 for(const c of ['',0,-1,100,1.5,Infinity,NaN]) {
  assert.equal(cantidadValida(c),false)
  const items=[]
  assert.equal(guardarLineaCarrito(items,morron.variantes[0],c),items)
 }
 assert.equal(cantidadValida('99'),true)
 const lleno=Array.from({length:200},(_,i)=>({id:'mock'+i,cantidad:1,precio:10}))
 assert.equal(guardarLineaCarrito(lleno,morron.variantes[0],1),lleno)
})

test('descuento decimal redondea al centavo igual que PostgreSQL',()=>{
 assert.equal(precioConDescuento(2.05,10),1.85)
 assert.equal(precioConDescuento(100.05,10),90.05)
 assert.equal(precioConDescuento(1234.56,12.34),1082.22)
})

test('la categoría acepta su nombre comercial nuevo sin cambiar el valor mix',()=>{
 const resultado=filtrarTienda(grupos,'mezclas listas para cocinar')
 assert.deepEqual(resultado.map(g=>g.vegetal.id),['m'])
 assert.equal(resultado[0].vegetal.categoria,'mix')
 assert.equal(resultado[0].vegetal.nombre,'Mix Sopa')
 assert.equal(filtrarTienda(grupos,'mezcla','mix').length,1)
})
