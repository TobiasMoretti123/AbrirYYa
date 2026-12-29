import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepararPedido,resultadoBrevo,secretoIgual} from '../supabase/functions/send-order-email/params.mjs'
const pedido=(cambio={})=>({
 numero_pedido:125,email:'cliente@example.com',nombre:'Cliente prueba',
 subtotal_productos:9500,costo_envio:2000,total:11500,metodo_entrega:'envio',
 pedido_detalles:[
 {nombre:'Cebolla',corte:'Cubos',peso:500,unidad_presentacion:'gramos',valor_presentacion:500,precio:2500,cantidad:2},
 {nombre:'Mix',corte:'Mix',peso:null,unidad_presentacion:'personas',valor_presentacion:3,precio:4500,cantidad:1}
 ],...cambio
})
test('resumen usa precios guardados, cantidades, número y presentación',()=>{
 const {to,params}=prepararPedido(pedido())
 assert.equal(to,'cliente@example.com')
 assert.equal(params.order_number,'000125')
 assert.equal(params.items[0].quantity,2)
 assert.match(params.items[0].description,/500 g · Cubos/)
 assert.match(params.items[1].description,/Para 3 personas/)
 assert.match(params.items[0].total,/5\.000/)
 assert.match(params.total,/11\.500/)
})
test('envío pendiente no anuncia un total definitivo ni envío gratis',()=>{
 const {params}=prepararPedido(pedido({metodo_entrega:'coordinar',costo_envio:0,total:9500}))
 assert.equal(params.shipping,'A coordinar')
 assert.match(params.total_label,/sin envío/)
 assert.match(params.delivery_message,/confirmar su costo/)
})
test('retiro y envío gratis se diferencian',()=>{
 assert.equal(prepararPedido(pedido({metodo_entrega:'retiro',costo_envio:0,total:9500})).params.shipping,'Retiro sin costo')
 assert.equal(prepararPedido(pedido({costo_envio:0,total:9500})).params.shipping,'Gratis')
})
test('rechaza totales inconsistentes, destinatarios y detalles inválidos',()=>{
 for(const p of [pedido({total:1}),pedido({email:'no válido'}),pedido({pedido_detalles:[]}),pedido({subtotal_productos:null}),pedido({metodo_entrega:'otro'})])
 assert.throws(()=>prepararPedido(p))
})
test('evita introducir etiquetas HTML desde datos del pedido',()=>{
 const p=pedido({nombre:'<img src=x>'})
 assert.doesNotMatch(prepararPedido(p).params.customer_name,/[<>]/)
})
test('solo reintenta rechazo explícito por límite, hasta tres intentos',()=>{
 assert.equal(resultadoBrevo(201,1).estado,'enviado')
 assert.equal(resultadoBrevo(429,1).estado,'pendiente')
 assert.equal(resultadoBrevo(429,3).estado,'revision')
 assert.equal(resultadoBrevo(502,1).estado,'revision')
 assert.equal(resultadoBrevo(400,1).estado,'revision')
})
test('secreto del servidor debe coincidir',async()=>{
 const s='a'.repeat(48)
 assert.ok(await secretoIgual(s,s))
 assert.equal(await secretoIgual('b'.repeat(48),s),false)
 assert.equal(await secretoIgual(null,s),false)
})
