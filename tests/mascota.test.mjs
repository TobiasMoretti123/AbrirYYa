import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

test('La mascota se integra de forma estática en Beneficios y conserva el carrusel de Inicio',()=>{
  const inicio=readFileSync(new URL('../src/pages/Dashboard.jsx',import.meta.url),'utf8')
  const css=readFileSync(new URL('../src/styles/mascota.css',import.meta.url),'utf8')
  assert.ok(existsSync(new URL('../src/assets/dino-vegetariano.webp',import.meta.url)))
  assert.match(inicio,/import dino from '..\/assets\/dino-vegetariano\.webp'/)
  assert.match(inicio,/className="beneficios-mascota"[^>]*loading="lazy"/)
  assert.match(inicio,/Gracias a Abrir y Ya, ahora soy vegetariano\./)
  assert.ok(inicio.indexOf('className="beneficios"')<inicio.indexOf('className="beneficios-mascota"'))
  assert.match(inicio,/<CarruselProductos\s*\/>/)
  assert.doesNotMatch(css,/position:\s*fixed|animation:/)
  assert.match(css,/max-width: 600px/)
})
