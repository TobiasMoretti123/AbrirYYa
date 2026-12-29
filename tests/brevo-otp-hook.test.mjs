import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'

const fuente=stripTypeScriptTypes(readFileSync(new URL('../supabase/functions/send-email/index.ts',import.meta.url),'utf8')).replace(/^\s*import .*\n/,'')
function mock({firma=true,estado=201,envExtra={}}={}){
 const env={BREVO_API_KEY:'clave-ficticia',SEND_EMAIL_HOOK_SECRET:'secreto-ficticio',BREVO_SENDER_EMAIL:'marketing@example.com',BREVO_SIGNUP_TEMPLATE_ID:'1',BREVO_RECOVERY_TEMPLATE_ID:'2',BREVO_PASSWORD_CHANGED_TEMPLATE_ID:'3',...envExtra}
 const llamadas=[]
 let handler
 class Webhook {
   verify(body){if(!firma)throw Error('firma');return JSON.parse(body)}
 }
 runInNewContext(fuente,{Webhook,Response,AbortSignal,console:{error(){},log(){}},Deno:{env:{get:k=>env[k]},serve:fn=>{handler=fn}},fetch:async(url,options)=>{llamadas.push({url,body:JSON.parse(options.body)});return {ok:estado<400,status:estado}}})
 const enviar=(tipo='signup',token='005123')=>handler(new Request('https://example.com/',{method:'POST',body:JSON.stringify({user:{email:'cliente@example.com'},email_data:{email_action_type:tipo,token,token_hash:'no-enviar'}})}))
 return {enviar,llamadas}
}
test('hook envía el código exacto y únicamente los parámetros de plantilla',async()=>{
 const s=mock()
 const resultado=await s.enviar()
 assert.equal(resultado.status,200)
 assert.equal(s.llamadas[0].body.templateId,1)
 assert.deepEqual(s.llamadas[0].body.params,{code:'005123'})
 assert.doesNotMatch(JSON.stringify(s.llamadas[0].body),/no-enviar|token_hash|\/auth\/v1\/verify/)
})
test('hook utiliza la plantilla de recuperación',async()=>{
 const s=mock();assert.equal((await s.enviar('recovery')).status,200)
 assert.equal(s.llamadas[0].body.templateId,2)
})
test('firma inválida, token inválido o tipo de correo no previsto no envían nada',async()=>{
 const a=mock({firma:false});assert.equal((await a.enviar()).status,401);assert.equal(a.llamadas.length,0)
 const b=mock();assert.equal((await b.enviar('signup','123')).status,400);assert.equal((await b.enviar('invite')).status,400);assert.equal(b.llamadas.length,0)
})
test('rechazo de Brevo y falta de secretos no se presentan como éxito',async()=>{
 const s=mock({estado:400});assert.equal((await s.enviar()).status,502)
 const a=mock({envExtra:{BREVO_API_KEY:''}});assert.equal((await a.enviar()).status,503);assert.equal(a.llamadas.length,0)
})

test('aviso de contraseña modificada no necesita OTP ni envía params',async()=>{
 const s=mock();assert.equal((await s.enviar('password_changed_notification',null)).status,200)
 assert.equal(s.llamadas[0].body.templateId,3);assert.equal('params' in s.llamadas[0].body,false)
})
