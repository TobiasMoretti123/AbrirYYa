import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filtrarCatalogoAdmin, filtrarUsuariosAdmin, pesosCategoria, datosProducto, preciosValidos } from '../src/utils/listadosAdmin.js'

const catalogo = [
  {id:'v',nombre:'Morrón',categoria:'vegetal',activo:true},
  {id:'m',nombre:'Mix Sopa',categoria:'mix',ingredientes:'Zapallo, cebolla y puerro',activo:true},
  {id:'z',nombre:'Zapallo',categoria:'vegetal',activo:false}
]
const usuarios = [
  {id:'1',nombre:'José',apellido:'Pérez',email:'cliente@example.test',es_administrador:false,telefono:'+5491112345678',direccion:'Avellaneda'},
  {id:'2',nombre:'Ana',apellido:'López',email:'admin@example.test',es_administrador:true}
]

test('el listado unificado muestra ambos tipos y mantiene los filtros independientes', () => {
  assert.deepEqual(filtrarCatalogoAdmin(catalogo,'').map(p=>p.id), ['v','m','z'])
  assert.deepEqual(filtrarCatalogoAdmin(catalogo,'zapallo','mix').map(p=>p.id), ['m'])
  assert.deepEqual(filtrarCatalogoAdmin(catalogo,'','vegetal','inactivo').map(p=>p.id), ['z'])
  assert.deepEqual(filtrarCatalogoAdmin(catalogo,' MORRON ','todos','activo').map(p=>p.id), ['v'])
})
test('búsqueda de usuarios por nombre, contacto y rol', () => {
  assert.deepEqual(filtrarUsuariosAdmin(usuarios,'jose perez').map(u=>u.id), ['1'])
  assert.deepEqual(filtrarUsuariosAdmin(usuarios,'12345678','cliente').map(u=>u.id), ['1'])
  assert.deepEqual(filtrarUsuariosAdmin(usuarios,'admin','admin').map(u=>u.id), ['2'])
  assert.deepEqual(filtrarUsuariosAdmin(usuarios,'jose','admin'),[])
})
test('los vegetales conservan cuatro pesos y los mixes tres', () => {
  assert.deepEqual(pesosCategoria('vegetal'),[100,250,500,1000])
  assert.deepEqual(pesosCategoria('mix'),[250,500,1000])
  const f={categoria:'mix',precios:{100:'',250:1000,500:2000,1000:3000}}
  assert.equal(preciosValidos(f),true)
  assert.equal(preciosValidos({...f,categoria:'vegetal'}),false)
  assert.equal(preciosValidos({...f,precios:{...f.precios,250:0}}),false)
  assert.equal(preciosValidos({...f,precios:{...f.precios,250:Infinity}}),false)
})
test('payload del mix incluye ingredientes y no agrega peso de 100g', () => {
  const f={id:'m',categoria:'mix',nombre:' Mix ',ingredientes:' Zapallo ',activo:true,precios:{100:1,250:2,500:3,1000:4}}
  const cortes=[{corte:'Mix',imagen:'foto.webp'}]
  assert.deepEqual(datosProducto(f,cortes),{id:'m',nombre:'Mix',ingredientes:'Zapallo',activo:true,cortes,precios:[{peso:250,precio:2},{peso:500,precio:3},{peso:1000,precio:4}]})
})
test('payload vegetal mantiene los cortes y cuatro presentaciones sin ingredientes', () => {
  const f={id:'v',categoria:'vegetal',nombre:'Cebolla',ingredientes:'',activo:false,precios:{100:'1',250:'2',500:'3',1000:'4'}}
  const cortes=[{corte:'Picado',imagen:null},{corte:'Juliana',imagen:'foto.webp'}]
  const payload=datosProducto(f,cortes)
  assert.equal(payload.activo,false)
  assert.deepEqual(payload.cortes,cortes)
  assert.deepEqual(payload.precios,[{peso:100,precio:1},{peso:250,precio:2},{peso:500,precio:3},{peso:1000,precio:4}])
  assert.equal('ingredientes' in payload,false)
})
