import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const leer=r=>readFileSync(new URL('../src/'+r,import.meta.url),'utf8')

test('Inicio queda disponible desde el logo, sin enlace independiente en menú',()=>{
 const menu=leer('components/Menu.jsx')
 assert.match(menu,/onClick=\{irAlInicio\}/)
 assert.match(menu,/onNavigate\('inicio'\)/)
 assert.match(menu,/aria-current=\{pagina==='inicio'\?'page':undefined\}/)
 assert.doesNotMatch(menu,/>Inicio<\/button>|id:\s*'inicio',\s*texto/)
 assert.match(menu,/enlacesTienda\.map/)
})
test('se vuelve a inicio tras login o registro con sesión, sin quitar beta ni recuperación',()=>{
 const app=leer('App.jsx')
 assert.match(app,/useState\('inicio'\)/)
 assert.match(app,/await iniciarSesion\(email, password\)\s*setPagina\('inicio'\)\s*await cargarPerfil\(user\)/)
 assert.match(app,/if \(!resultado.session\) return \{ confirmationRequired: true \}\s*setPagina\('inicio'\)/)
 assert.match(app,/betaPrivada/)
 assert.match(app,/recuperacion.activa/)
})
test('Instagram se muestra una sola vez en la portada, antes de Beneficios',()=>{
 const inicio=leer('pages/Dashboard.jsx')
 assert.equal((inicio.match(/https:\/\/www\.instagram\.com\/abrir\.yya\//g)||[]).length,1)
 assert.ok(inicio.indexOf('className="hero-instagram"')<inicio.indexOf('className="beneficios"'))
 assert.match(inicio,/target="_blank" rel="noopener noreferrer"/)
 assert.doesNotMatch(inicio,/className="home-cta"/)
})
