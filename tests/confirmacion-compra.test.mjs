import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../src/styles/aviso-compra.css',import.meta.url),'utf8')
test('el éxito se muestra sólo al cliente que hizo el pedido y después de crearlo',()=>{
  assert.match(src,/await crearPedido\(carrito,clave,cotizacion\)[\s\S]*?setAvisoCompra\(\{\s*usuarioId: usuarioActual.id/)
  assert.match(src,/!usuarioActual.esAdministrador && avisoCompra\?\.usuarioId===usuarioActual.id/)
  assert.match(src,/if\(metodo==='coordinar'\)setPagina\('pedidos'\)/)
})
test('el aviso se puede cerrar, expira y se limpia al navegar',()=>{
  assert.match(src,/aria-label="Cerrar aviso de compra" onClick=\{\(\)=>setAvisoCompra\(null\)\}/)
  assert.match(src,/setTimeout\(\(\) => setAvisoCompra\(null\), 15000\)/)
  assert.match(src,/return \(\) => window.clearTimeout\(timer\)/)
  assert.match(src,/function navegar\(destino\) \{\s*setAvisoCompra\(null\)\s*setPagina\(destino\)/)
  assert.match(src,/<Menu usuario=\{usuarioActual\} pagina=\{paginaSegura\} onNavigate=\{navegar\}/)
  assert.match(src,/Dashboard usuario=\{usuarioActual\} onNavigate=\{navegar\}/)
})
test('estilo independiente, texto grande y botón accesible',()=>{
  assert.match(src,/className="confirmacion-compra-mensaje" role="status"/)
  assert.match(css,/font-size: 20px/)
  assert.match(css,/height: 44px/)
  assert.match(css,/focus-visible/)
  assert.match(css,/@media \(max-width: 600px\)/)
  assert.doesNotMatch(src,/className="carrito-aviso"/)
})
