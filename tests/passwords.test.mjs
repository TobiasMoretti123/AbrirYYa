import {test} from 'node:test'
import assert from 'node:assert/strict'
import {esRetornoRecuperacion,urlRecuperacion,validarPasswordNueva,mensajeErrorPassword} from '../src/utils/passwords.js'
import {crearServicioPassword} from '../src/utils/passwordFlow.js'

const pass='Nueva!234', old='Anterior!234'
function servicio({id='a',recoveryId=null,updateError=null,signOutError=null,session=null}={}){
  const llamadas=[]
  const auth={
    resetPasswordForEmail:async (...x)=>{llamadas.push(['reset',...x]);return {error:{code:'email_address_not_authorized'}}},
    getUser:async()=>({data:{user:{id}},error:null}),
    updateUser:async x=>{llamadas.push(['update',x]);return {error:updateError}},
    signOut:async x=>{llamadas.push(['signOut',x]);return {error:signOutError}},
    getSession:async()=>({data:{session},error:null})
  }
  return {llamadas,...crearServicioPassword(auth,()=>({usuarioId:recoveryId}),()=> 'https://abriryya.example/?other=foo#secret')}
}
test('ruta de recuperación sin fragmentos ni redirecciones ajenas',()=>{
  assert.equal(urlRecuperacion('https://abriryya.example/?next=https://otro.example#access_token=secreto'),'https://abriryya.example/?recuperar=1')
  assert.equal(esRetornoRecuperacion('https://abriryya.example/#type=recovery&access_token=ejemplo'),true)
  assert.equal(esRetornoRecuperacion('https://abriryya.example/?recuperar=1'),true)
  assert.equal(esRetornoRecuperacion('https://abriryya.example/#type=signup'),false)
})
test('la contraseña cumple requisitos, coincidencia, longitud y no se repite',()=>{
  assert.equal(validarPasswordNueva(pass,pass,old),'')
  assert.ok(validarPasswordNueva('abc','abc'))
  assert.ok(validarPasswordNueva(pass,old))
  assert.ok(validarPasswordNueva(pass,pass,''))
  assert.ok(validarPasswordNueva(pass,pass,pass))
  assert.ok(validarPasswordNueva('Aa1!'+ 'é'.repeat(35),'Aa1!'+ 'é'.repeat(35)))
})
test('solicitud normaliza correo y no filtra el error de destinatario',async()=>{
  const s=servicio()
  await s.solicitarRecuperacion(' Usuario@Ejemplo.COM ')
  assert.deepEqual(s.llamadas,[['reset','usuario@ejemplo.com',{redirectTo:'https://abriryya.example/?recuperar=1'}]])
  await assert.rejects(s.solicitarRecuperacion('correo inválido'))
})
test('cambio de contraseña envía la actual para validación por Auth',async()=>{
  const s=servicio()
  await s.cambiarPassword('a',old,pass,pass)
  assert.deepEqual(s.llamadas,[['update',{password:pass,current_password:old}]])
})
test('cambio sin contraseña actual o con ID distinto no actualiza',async()=>{
  const s=servicio()
  await assert.rejects(s.cambiarPassword('a',undefined,pass,pass))
  await assert.rejects(s.cambiarPassword('b',old,pass,pass))
  assert.deepEqual(s.llamadas,[])
})
test('recuperación sólo con evento PASSWORD_RECOVERY y usuario coincidente',async()=>{
  const sinEvento=servicio()
  await assert.rejects(sinEvento.restablecerPassword('a',pass,pass))
  const otro=servicio({recoveryId:'b'})
  await assert.rejects(otro.restablecerPassword('b',pass,pass))
  assert.equal(sinEvento.llamadas.length,0)
  assert.equal(otro.llamadas.length,0)
  const s=servicio({recoveryId:'a'})
  await s.restablecerPassword('a',pass,pass)
  assert.deepEqual(s.llamadas,[['update',{password:pass}]])
})
test('error de Auth se propaga y no se presenta como éxito',async()=>{
  const s=servicio({updateError:{code:'invalid_credentials'}})
  await assert.rejects(s.cambiarPassword('a',old,pass,pass),{code:'invalid_credentials'})
  assert.match(mensajeErrorPassword({code:'invalid_credentials'}),/actual no es correcta/)
})
test('cierre global tras cambio y cierre local al cancelar recuperación',async()=>{
  const s=servicio()
  await s.cerrarSesionPassword()
  await s.cerrarSesionPassword('local')
  assert.deepEqual(s.llamadas,[['signOut',{scope:'global'}],['signOut',{scope:'local'}]])
  const error=servicio({signOutError:{code:'error'},session:{user:{id:'a'}}})
  await assert.rejects(error.cerrarSesionPassword())
})
