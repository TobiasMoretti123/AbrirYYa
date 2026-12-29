import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crearServicioCodigo,codigoValido,normalizarCodigo,mensajeErrorCodigo} from '../src/utils/codigoAuth.js'

function mock({sesion=null,error=null,resultado={session:{user:{id:'cliente'}}}}={}){
 const llamadas=[]
 const auth={
   getSession:async()=>({data:{session:sesion},error:null}),
   verifyOtp:async datos=>{llamadas.push(['verifyOtp',datos]);return {data:resultado,error}},
   resend:async datos=>{llamadas.push(['resend',datos]);return {error:{code:'user_not_found'}}}
 }
 return {...crearServicioCodigo(auth),llamadas}
}
test('OTP conserva ceros iniciales y exige exactamente 6 dígitos',()=>{
 assert.equal(normalizarCodigo(' 005-123 '),'005123')
 assert.ok(codigoValido('005123'))
 for(const valor of ['12345','1234567','abc123',123456,null])assert.equal(codigoValido(valor),false)
})
test('confirmación delega la comprobación a Supabase',async()=>{
 const s=mock()
 await s.verificarCodigo(' Persona@Ejemplo.COM ','005123','confirmacion')
 assert.deepEqual(s.llamadas,[['verifyOtp',{email:'persona@ejemplo.com',token:'005123',type:'email'}]])
})
test('recuperación solicita el tipo de evento correcto',async()=>{
 const s=mock()
 await s.verificarCodigo('persona@ejemplo.com','005123','recuperacion')
 assert.equal(s.llamadas[0][1].type,'recovery')
})
test('no sustituye una sesión existente',async()=>{
 const s=mock({sesion:{user:{id:'otra'}}})
 await assert.rejects(s.verificarCodigo('persona@ejemplo.com','005123','recuperacion'),{code:'sesion_activa'})
 assert.equal(s.llamadas.length,0)
})
test('rechaza datos incorrectos y códigos inválidos antes de enviar',async()=>{
 const s=mock()
 await assert.rejects(s.verificarCodigo('correo','005123','recuperacion'))
 await assert.rejects(s.verificarCodigo('persona@ejemplo.com','123','recuperacion'))
 await assert.rejects(s.verificarCodigo('persona@ejemplo.com','005123','otro'))
 assert.equal(s.llamadas.length,0)
})
test('código vencido o sin sesión no es un éxito',async()=>{
 const s=mock({error:{code:'otp_expired'}})
 await assert.rejects(s.verificarCodigo('persona@ejemplo.com','005123','recuperacion'),{code:'otp_expired'})
 assert.match(mensajeErrorCodigo({code:'otp_expired'}),/venció/)
 await assert.rejects(mock({resultado:{session:null}}).verificarCodigo('persona@ejemplo.com','005123','confirmacion'))
})
test('reenvío usa signup sin crear cuentas ni revelar el error de destinatario',async()=>{
 const s=mock()
 await s.reenviarConfirmacion(' Persona@Ejemplo.COM ')
 assert.deepEqual(s.llamadas,[['resend',{type:'signup',email:'persona@ejemplo.com'}]])
})
