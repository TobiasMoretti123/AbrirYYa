import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const leer = p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8')

test('Indicador temático reutilizable respeta movimiento reducido y usa estado accesible',()=>{
  assert.match(leer('components/IndicadorCarga.jsx'),/🌱/)
  assert.match(leer('components/IndicadorCarga.jsx'),/role:'status'/)
  assert.match(leer('styles/carga.css'),/prefers-reduced-motion:reduce/)
})

test('Todas las pantallas que esperan datos presentan el indicador',()=>{
  for(const p of ['App.jsx','pages/GestionUsuarios.jsx','pages/GestionProductos.jsx','pages/GestionComercial.jsx','pages/Productos.jsx','pages/GestionEnvios.jsx','pages/ActualizarPrecios.jsx','pages/Estadisticas.jsx','pages/ConfigEnvios.jsx','pages/MiPerfil.jsx','components/Carrito.jsx','components/Login.jsx','components/Registro.jsx','components/RestablecerPassword.jsx','components/SolicitarRecuperacion.jsx','components/Modal.jsx','components/BuscadorDomicilio.jsx','components/DomicilioEditor.jsx']){
    assert.match(leer(p),/<IndicadorCarga\b/,p)
  }
})

test('Imágenes esperan load/error, reinician por src y conservan carga diferida en la tienda',()=>{
  const imagen=leer('components/ImagenConCarga.jsx')
  assert.match(imagen,/key=\{props\.src/)
  assert.match(imagen,/onLoad=\{e => terminar\(true,e\)\}/)
  assert.match(imagen,/onError=\{e => terminar\(false,e\)\}/)
  assert.match(imagen,/ref\.current\?\.complete/)
  assert.match(imagen,/Imagen no disponible/)
  assert.match(leer('pages/Productos.jsx'),/<ImagenConCarga[^>]*loading="lazy"/)
  assert.match(leer('components/CarruselProductos.jsx'),/fotoLista === actual\?\.id/)
  assert.match(leer('components/CarruselProductos.jsx'),/onLoad=\{\(\) => setFotoLista\(actual\.id\)\}/)
})
