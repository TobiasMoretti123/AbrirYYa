import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crearServicioCodigo} from '../src/utils/codigoAuth.js'
import {crearServicioPassword} from '../src/utils/passwordFlow.js'

const leer=r=>readFileSync(new URL('../'+r,import.meta.url),'utf8')
test('publicación habilita indexación y conserva encabezados de seguridad',()=>{
 assert.doesNotMatch(leer('index.html'),/noindex/i)
 assert.doesNotMatch(leer('public/_headers'),/noindex/i)
 assert.match(leer('public/_headers'),/X-Frame-Options: DENY/)
 assert.match(leer('public/sitemap.xml'),/https:\/\/abriryya.com\//)
 assert.match(leer('.env.example'),/VITE_REGISTRO_PUBLICO=true/)
})
test('captcha se transmite a confirmación y recuperación sin alterar el flujo sin captcha',async()=>{
 const llamadas=[]
 const auth={
 getSession:async()=>({data:{session:null}}),
 verifyOtp:async p=>{llamadas.push(p);return {data:{session:{user:{id:'1'}}}}},
 resend:async p=>llamadas.push(p),
 resetPasswordForEmail:async (e,p)=>llamadas.push(p)
 }
 const codigo=crearServicioCodigo(auth)
 const password=crearServicioPassword(auth,()=>({}),()=> 'http://localhost:5173/')
 await codigo.verificarCodigo('cliente@example.com','012345','confirmacion','token-prueba')
 await codigo.reenviarConfirmacion('cliente@example.com','token-nuevo')
 await password.solicitarRecuperacion('cliente@example.com','token-recuperacion')
 await password.solicitarRecuperacion('cliente@example.com')
 assert.equal(llamadas[0].options.captchaToken,'token-prueba')
 assert.equal(llamadas[1].options.captchaToken,'token-nuevo')
 assert.equal(llamadas[2].captchaToken,'token-recuperacion')
 assert.equal('captchaToken' in llamadas[3],false)
})
test('API pública utiliza clave de sitio y no expone secretos de Brevo o Turnstile',()=>{
 const captcha=leer('src/components/Captcha.jsx')
 assert.match(captcha,/VITE_TURNSTILE_SITE_KEY/)
 assert.match(captcha,/challenges.cloudflare.com/)
 assert.match(captcha,/expired-callback/)
 assert.doesNotMatch(captcha,/SECRET|BREVO_API_KEY|service_role/)
 const registro=leer('src/services/usuarioService.js')
 assert.doesNotMatch(registro,/es_administrador:\s*datos/)
})
