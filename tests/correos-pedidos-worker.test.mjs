import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import {prepararPedido,resultadoBrevo,secretoIgual} from '../supabase/functions/send-order-email/params.mjs'

const fuente=stripTypeScriptTypes(readFileSync(new URL('../supabase/functions/send-order-email/index.ts',import.meta.url),'utf8')).replace(/^import .*\n/gm,'')
const secreto='secreto-de-prueba-no-real-'.repeat(2)
function mock({status=201,estado='Pendiente',errorRed=false}={}){
 const env={ORDER_EMAIL_WEBHOOK_SECRET:secreto,SUPABASE_URL:'https://example.com',SUPABASE_SERVICE_ROLE_KEY:'ficticia',BREVO_API_KEY:'ficticia',BREVO_SENDER_EMAIL:'ventas@example.com',BREVO_ORDER_TEMPLATE_ID:'4'}
 const fila={pedido_id:'00000000-0000-4000-8000-000000000001',lease_id:'reserva',intentos:1}
 const pedido={numero_pedido:9,nombre:'Test',email:'test@example.com',estado,subtotal_productos:1000,total:1000,costo_envio:0,metodo_entrega:'retiro',pedido_detalles:[{nombre:'Zapallo',corte:'Cubos',peso:250,unidad_presentacion:'gramos',valor_presentacion:250,precio:1000,cantidad:1}]}
 let handler,claims=0
 const envios=[],cambios=[]
 const admin={rpc:async()=>({data:++claims===1?[fila]:[],error:null}),
   from(tabla){
      const q={select:()=>q,eq:()=>q,update(cambio){cambios.push(cambio);return q},
        single:async()=>({data:tabla==='pedidos'?pedido:{pedido_id:fila.pedido_id},error:null})}
      return q
   }}
 runInNewContext(fuente,{Response,AbortSignal,Date,console:{log(){},error(){}},Deno:{env:{get:k=>env[k]},serve:f=>{handler=f}},createClient:()=>admin,prepararPedido,resultadoBrevo,secretoIgual,fetch:async(url,op)=>{envios.push(JSON.parse(op.body));if(errorRed)throw Error('red');return new Response(null,{status})}})
 const llamar=(key=secreto)=>handler(new Request('https://example.com/',{method:'POST',headers:{'x-order-email-secret':key}}))
 return {llamar,envios,cambios,claims:()=>claims}
}
test('llamada sin secreto no accede a la cola',async()=>{
 const s=mock();assert.equal((await s.llamar('falso')).status,401);assert.equal(s.claims(),0)
})
test('envía plantilla 4 a destinatario de la base y cierra como enviado',async()=>{
 const s=mock();assert.equal((await s.llamar()).status,200)
 assert.equal(s.envios[0].templateId,4)
 assert.equal(s.envios[0].to[0].email,'test@example.com')
 assert.ok(s.envios[0].headers.idempotencyKey)
 assert.equal(s.cambios[0].estado,'enviado')
})
test('cancelado antes del despacho no envía',async()=>{
 const s=mock({estado:'Cancelado'});await s.llamar();assert.equal(s.envios.length,0);assert.equal(s.cambios[0].estado,'omitido')
})
test('rechazo explícito 429 agenda reintento; timeout va a revisión',async()=>{
 const a=mock({status:429});await a.llamar();assert.equal(a.cambios[0].estado,'pendiente')
 const b=mock({errorRed:true});await b.llamar();assert.equal(b.cambios[0].estado,'revision')
})
