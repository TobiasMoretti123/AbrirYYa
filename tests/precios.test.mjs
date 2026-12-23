import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularPrecioNuevo, cambiarSeleccion, filtrarProductos, crearPlanActualizacion } from '../src/utils/precios.js'

const productos = [
  {id:'a',nombre:'Morrón',categoria:'vegetal'},
  {id:'z',nombre:'Zapallo',categoria:'vegetal'},
  {id:'m',nombre:'Mix de sopa',categoria:'mix'}
]
const precios = [
  {id:'a100',vegetal_id:'a',peso:100,precio:1000},
  {id:'a500',vegetal_id:'a',peso:500,precio:2100},
  {id:'z100',vegetal_id:'z',peso:100,precio:1200},
  {id:'z500',vegetal_id:'z',peso:500,precio:2300},
  {id:'m500',vegetal_id:'m',peso:500,precio:4200}
]

test('búsqueda sin tildes ni distinción de mayúsculas', () => {
  assert.deepEqual(filtrarProductos(productos,' MORRON ','todos',false,[]).map(p=>p.id),['a'])
})
test('filtros de categoría y solo seleccionados no cambian los ids', () => {
  const ids = ['a','m']
  assert.deepEqual(filtrarProductos(productos,'','vegetal',true,ids).map(p=>p.id),['a'])
  assert.deepEqual(ids,['a','m'])
})
test('checkbox de visibles conserva los productos fuera del filtro', () => {
  assert.deepEqual(cambiarSeleccion(['a','m'],['z'],true),['a','m','z'])
  assert.deepEqual(cambiarSeleccion(['a','m','z'],['a','z'],false),['m'])
  assert.deepEqual(cambiarSeleccion(['a'],['a','a'],true),['a'])
})
test('porcentaje, importe y disminución con redondeo al múltiplo más próximo', () => {
  assert.equal(calcularPrecioNuevo(2300,'porcentaje','10','100'),2500)
  assert.equal(calcularPrecioNuevo(2300,'importe','80',50),2400)
  assert.equal(calcularPrecioNuevo(2300,'porcentaje','-10',100),2100)
  assert.equal(calcularPrecioNuevo(2500,'importe','-150',100),2400)
})
test('empates decimales equivalentes al round(numeric) de PostgreSQL', () => {
  assert.equal(calcularPrecioNuevo('100.10','importe','0.4',1),101)
  assert.equal(calcularPrecioNuevo(100,'importe','-100.5',1),-1)
  assert.equal(calcularPrecioNuevo(10,'porcentaje','1e1',1),11)
})
test('el RPC incluye todos los pesos incluso cuando la vista está filtrada', () => {
  const ids = ['a','z','m']
  const visibles = filtrarProductos(productos,'zapallo','vegetal',false,ids)
  assert.equal(visibles.length,1)
  const plan = crearPlanActualizacion(precios,ids,'porcentaje',10,100)
  assert.equal(plan.valido,true)
  assert.deepEqual(plan.parametros,{p_ids:ids,p_porcentaje:10,p_importe:0,p_redondeo:100,p_esperados:{a100:1000,a500:2100,z100:1200,z500:2300,m500:4200}})
})
test('una presentación oculta inválida impide guardar toda la operación', () => {
  const plan=crearPlanActualizacion(precios,['a'],'importe',-1000,100)
  assert.equal(plan.valido,false)
  assert.equal(plan.parametros,null)
  assert.deepEqual(plan.invalidas.map(p=>p.id),['a100'])
})
test('sin selección, variación vacía, cero o infinita no hay RPC', () => {
  for (const valor of ['',0,Infinity,NaN]) {
    assert.equal(crearPlanActualizacion(precios,['a'],'porcentaje',valor,100).valido,false)
  }
  assert.equal(crearPlanActualizacion(precios,[],'porcentaje',10,100).valido,false)
  assert.equal(calcularPrecioNuevo(100,'importe',5,3),null)
})
test('el plan independiente conserva la instantánea al modificar datos posteriores', () => {
  const lista=precios.map(p=>({...p}))
  const plan=crearPlanActualizacion(lista,['z'],'importe',50,1)
  lista[2].precio=9000
  assert.equal(plan.parametros.p_esperados.z100,1200)
  assert.equal(plan.parametros.p_importe,50)
  assert.equal(plan.parametros.p_porcentaje,0)
})
