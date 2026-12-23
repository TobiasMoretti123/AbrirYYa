import {test} from 'node:test'
import assert from 'node:assert/strict'
import {avisoProductoAgregado} from '../src/utils/tienda.js'

const variante=(nombre,categoria,corte,r)=>({v:{nombre,categoria},c:{corte},r,p:{id:'p'}})
test('aviso de vegetal con corte, cantidad y gramos',()=>{
  const v=variante('Apio','vegetal','Picado',{peso:250})
  assert.deepEqual(avisoProductoAgregado(v,2),{titulo:'Apio · Picado',detalle:'2 unidades de 250 g'})
  assert.equal(avisoProductoAgregado(v,1).detalle,'1 unidad de 250 g')
})
test('aviso de mezcla por peso sin etiqueta de corte Mix',()=>{
  const v=variante('Ensalada tricolor','mix','Mix',{peso:1000})
  assert.deepEqual(avisoProductoAgregado(v,3),{titulo:'Ensalada tricolor',detalle:'3 unidades de 1 kg'})
})
test('aviso de mezcla por personas conserva la presentación por unidad',()=>{
  const v=variante('Tarta','mix','Mix',{unidad_presentacion:'personas',valor_presentacion:4,peso:null})
  assert.deepEqual(avisoProductoAgregado(v,2),{titulo:'Tarta',detalle:'2 unidades · para 4 personas c/u'})
  assert.equal(avisoProductoAgregado(v,1).detalle,'1 unidad · para 4 personas')
  assert.equal(avisoProductoAgregado({...v,r:{unidad_presentacion:'personas',valor_presentacion:2}},1).detalle,'1 unidad · para 2 personas')
})
