import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filtrarPedidosAdmin, filtrarOfertasAdmin, numeroPedido, resumenCompra } from '../src/utils/listadosAdmin.js'

const pedidos=[
  {id:'p1',numero_pedido:12,nombre:'José Pérez',email:'cliente@example.test',estado:'Pendiente'},
  {id:'p2',numero_pedido:13,nombre:'Ana',email:'ana@example.test',estado:'Entregado'},
  {id:'p3',numero_pedido:null,nombre:'Otro',estado:'Cancelado'}
]
test('filtrar pedidos por estado, número con ceros, cliente y correo',()=>{
  assert.equal(numeroPedido(pedidos[0]),'#000012')
  assert.equal(numeroPedido(pedidos[2]),'Sin número')
  assert.deepEqual(filtrarPedidosAdmin(pedidos,'JOSE PEREZ','Pendiente').map(p=>p.id),['p1'])
  assert.deepEqual(filtrarPedidosAdmin(pedidos,'#000012','Todos').map(p=>p.id),['p1'])
  assert.deepEqual(filtrarPedidosAdmin(pedidos,'ana@example','Entregado').map(p=>p.id),['p2'])
  assert.deepEqual(filtrarPedidosAdmin(pedidos,'ana','Cancelado'),[])
  assert.equal(filtrarPedidosAdmin(pedidos,'').length,3)
})
test('filtrar ofertas sin perder los grupos de peso ni tocar sus ids',()=>{
  const ofertas=[{nombre:'Morrón',peso:250,activo:true,ids:['a','b']},{nombre:'Morrón',peso:500,activo:false,ids:['c']},{nombre:'Mix Sopa',peso:500,activo:true,ids:['d']}]
  assert.deepEqual(filtrarOfertasAdmin(ofertas,'MORRON','activa','250').map(o=>o.ids),[['a','b']])
  assert.deepEqual(filtrarOfertasAdmin(ofertas,'','inactiva').map(o=>o.ids),[['c']])
  assert.equal(filtrarOfertasAdmin(ofertas,'','todos','500').length,2)
  assert.equal(filtrarOfertasAdmin(ofertas,'').length,3)
})
test('resumen conserva subtotal y total históricos e incluye el envío',()=>{
  const pedido={subtotal_productos:'2300.50',costo_envio:'700',total:'3000.50',pedido_detalles:[{precio:1000.25,cantidad:2}]}
  assert.deepEqual(resumenCompra(pedido),{items:pedido.pedido_detalles,subtotal:2300.5,envio:700,total:3000.5})
})
test('pedidos antiguos calculan el subtotal desde sus propios detalles',()=>{
  assert.deepEqual(resumenCompra({total:'300',pedido_detalles:[{precio:'100',cantidad:3}]}),{items:[{precio:'100',cantidad:3}],subtotal:300,envio:0,total:300})
})
test('pedido sin detalles no provoca un error de render',()=>{
  assert.deepEqual(resumenCompra({total:200,subtotal_productos:200}),{items:[],subtotal:200,envio:0,total:200})
})
