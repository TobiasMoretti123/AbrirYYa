import {test} from 'node:test'
import assert from 'node:assert/strict'
import {agregarLineaCarrito,modificarCantidadCarrito,cantidadRestanteCarrito,subtotalCarrito,MAX_CANTIDAD,MAX_VARIANTES} from '../src/utils/tienda.js'
import {readFileSync} from 'node:fs'

const tarta={p:{id:'tarta-2'},v:{nombre:'Tarta/tortilla arbolitos'},c:{corte:'Mix',imagen:null},r:{peso:null,unidad_presentacion:'personas',valor_presentacion:2,precio:4500,base:4500}}
const cuatro={...tarta,p:{id:'tarta-4'},r:{...tarta.r,valor_presentacion:4,precio:8000,base:8000}}
test('agregar 5 y luego 2 unidades acumula 7 y calcula correctamente el subtotal',()=>{
 const antes=agregarLineaCarrito([],tarta,5)
 const despues=agregarLineaCarrito(antes,tarta,'2')
 assert.equal(antes[0].cantidad,5)
 assert.equal(despues.length,1)
 assert.equal(despues[0].cantidad,7)
 assert.equal(subtotalCarrito(despues),31500)
})
test('distintas presentaciones del mismo producto siguen siendo líneas independientes',()=>{
 let items=agregarLineaCarrito([],tarta,2)
 items=agregarLineaCarrito(items,cuatro,1)
 items=agregarLineaCarrito(items,tarta,3)
 assert.deepEqual(items.map(p=>[p.id,p.cantidad,p.valor_presentacion]),[['tarta-2',5,2],['tarta-4',1,4]])
 assert.equal(subtotalCarrito(items),30500)
})
test('el carrito edita la cantidad final, conserva precio y demás datos y no suma otra vez',()=>{
 const items=agregarLineaCarrito(agregarLineaCarrito([],cuatro,1),tarta,7)
 const editado=modificarCantidadCarrito(items,'tarta-2',3)
 assert.deepEqual(editado[1],{...items[1],cantidad:3})
 assert.equal(editado[0],items[0])
 assert.equal(items[1].cantidad,7)
 assert.equal(subtotalCarrito(editado),21500)
 assert.equal(modificarCantidadCarrito(editado,'tarta-2',3),editado)
})
test('rechaza cantidades inválidas y no permite crear líneas al editar',()=>{
 const items=agregarLineaCarrito([],tarta,1)
 for(const n of [0,-1,1.5,100,'',NaN,Infinity]){
  assert.equal(agregarLineaCarrito(items,tarta,n),items)
  assert.equal(modificarCantidadCarrito(items,tarta.p.id,n),items)
 }
 assert.equal(modificarCantidadCarrito(items,'inexistente',2),items)
})
test('mantiene el límite de 99 unidades acumuladas por presentación y permite liberar espacio',()=>{
 const items=agregarLineaCarrito([],tarta,98)
 assert.equal(cantidadRestanteCarrito(items,tarta.p.id),1)
 assert.equal(agregarLineaCarrito(items,tarta,2),items)
 const lleno=agregarLineaCarrito(items,tarta,1)
 assert.equal(lleno[0].cantidad,MAX_CANTIDAD)
 assert.equal(cantidadRestanteCarrito(lleno,tarta.p.id),0)
 assert.equal(agregarLineaCarrito(lleno,tarta,1),lleno)
 assert.equal(cantidadRestanteCarrito(modificarCantidadCarrito(lleno,tarta.p.id,1),tarta.p.id),98)
})
test('el máximo de líneas distintas no impide sumar a una variante que ya está en el carrito',()=>{
 const lleno=Array.from({length:MAX_VARIANTES},(_,i)=>({id:i===0?tarta.p.id:'otro-'+i,cantidad:1,precio:4500}))
 assert.equal(cantidadRestanteCarrito(lleno,cuatro.p.id),0)
 assert.equal(agregarLineaCarrito(lleno,cuatro,1),lleno)
 assert.equal(agregarLineaCarrito(lleno,tarta,1)[0].cantidad,2)
})
test('la oferta se conserva al editar unidades y los centavos no acumulan errores',()=>{
 const oferta={...tarta,r:{...tarta.r,precio:1000.25,base:1200}}
 const items=agregarLineaCarrito(agregarLineaCarrito([],oferta,3),oferta,2)
 const editado=modificarCantidadCarrito(items,tarta.p.id,4)
 assert.equal(editado[0].precio,1000.25)
 assert.equal(editado[0].precioOriginal,1200)
 assert.equal(subtotalCarrito(editado),4001)
})
test('la cotización existente sigue vinculada al subtotal y no se usa tras cambiarlo',()=>{
 const a=agregarLineaCarrito([],tarta,5),b=modificarCantidadCarrito(a,tarta.p.id,4)
 const firma=items=>JSON.stringify(['envio',{direccion:'Prueba'},subtotalCarrito(items)])
 assert.notEqual(firma(a),firma(b))
 const jsx=readFileSync(new URL('../src/components/Carrito.jsx',import.meta.url),'utf8')
 assert.match(jsx,/JSON.stringify\(\[metodo,metodo==='envio'\?dir:null,total\]\)/)
 assert.match(jsx,/q\?\.firma===firma/)
 assert.match(jsx,/disabled=\{ocupado\|\|busy\|\|!valida\}/)
})
