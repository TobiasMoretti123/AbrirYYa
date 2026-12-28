import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { productosCarrusel } from '../src/utils/carrusel.js'

function catalogo() {
  const datos = { vegetales: [], cortes: [], precios: [], productos: [], ofertas: [] }
  const agregar = (id, nombre, imagen, activo = true, varianteActiva = true, precioActivo = true) => {
    datos.vegetales.push({id,nombre,activo})
    datos.cortes.push({id:'c'+id,vegetal_id:id,corte:'Picado',imagen})
    datos.precios.push({id:'r'+id,vegetal_id:id,peso:100,precio:1000,activo:precioActivo})
    datos.productos.push({id:'p'+id,vegetal_id:id,corte_id:'c'+id,precio_id:'r'+id,activo:varianteActiva})
  }
  agregar('1','Brócoli','brocoli.webp')
  agregar('2','Acelga','acelga.webp')
  agregar('3','Zanahoria','zanahoria.webp')
  agregar('4','Cebolla',null)
  agregar('5','Batata','batata.webp',false)
  agregar('6','Ajo','ajo.webp',true,false)
  agregar('7','Apio','apio.webp',true,true,false)
  // Una segunda presentación del mismo vegetal no genera otra diapositiva.
  datos.precios.push({id:'r2b',vegetal_id:'2',peso:250,precio:2000,activo:true})
  datos.productos.push({id:'p2b',vegetal_id:'2',corte_id:'c2',precio_id:'r2b',activo:true})
  return datos
}

test('Carrusel prioriza vegetales de ejemplo, usa fotos reales y no devuelve precios ni variantes repetidas', () => {
  const items = productosCarrusel(catalogo(), (_,p,r)=>Number(r.precio))
  assert.deepEqual(items,[
    {id:'2',nombre:'Acelga',imagen:'acelga.webp'},
    {id:'1',nombre:'Brócoli',imagen:'brocoli.webp'},
    {id:'3',nombre:'Zanahoria',imagen:'zanahoria.webp'}
  ])
})
test('Carrusel admite menos imágenes o catálogo vacío', () => {
  assert.equal(productosCarrusel(catalogo(), (_,p,r)=>Number(r.precio),1).length,1)
  assert.deepEqual(productosCarrusel(null,()=>0),[])
})
test('Instagram queda solamente en Inicio y el carrusel no imprime precios', () => {
  const leer = p => readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
  assert.doesNotMatch(leer('pages/SobreNosotros.jsx'),/instagram|@abrir\.yya/i)
  assert.match(leer('pages/Dashboard.jsx'),/<CarruselProductos\s*\/>/)
  assert.doesNotMatch(leer('components/CarruselProductos.jsx'),/moneda\(|\{actual\.precio|Precio:/)
})

test('Inicio conserva el hero y beneficios originales, con el carrusel en lugar del logo grande', () => {
  const inicio = readFileSync(new URL('../src/pages/Dashboard.jsx',import.meta.url),'utf8')
  assert.match(inicio,/className="hero-abrir"/)
  assert.match(inicio,/className="hero-copy"/)
  assert.match(inicio,/Comer rico y saludable todos los días puede ser mucho más fácil/)
  assert.doesNotMatch(inicio,/landing-compacta|portada-compacta|hero-logo|hero-art/)
  const hero = inicio.slice(inicio.indexOf('className="hero-abrir"'),inicio.indexOf('</section>'))
  assert.match(hero,/<CarruselProductos\s*\/>/)
  assert.equal((inicio.match(/<CarruselProductos\s*\/>/g)||[]).length,1)
})

test('Sobre nosotras sustituye los emojis por el carrusel de fotos sin controles visibles', () => {
  const about = readFileSync(new URL('../src/pages/SobreNosotros.jsx',import.meta.url),'utf8')
  const carrusel = readFileSync(new URL('../src/components/CarruselProductos.jsx',import.meta.url),'utf8')
  assert.match(about,/<CarruselProductos soloImagenes\s*\/>/)
  assert.doesNotMatch(about,/className="about-symbol"/)
  const modoFotos = carrusel.slice(carrusel.indexOf('if (soloImagenes)'),carrusel.indexOf('return <section className="portada-carrusel"'))
  assert.match(modoFotos,/fotoActual/)
  assert.doesNotMatch(modoFotos,/<button|actual\.nombre|portada-carrusel-contador/)
  assert.match(carrusel,/soloImagenes = false/)
})

test('Sobre nosotras alterna mezclas y vegetales y nunca repite productos ni fotos de Inicio', async () => {
  const { productosCarruselSobreNosotras } = await import('../src/utils/carrusel.js')
  const datos = catalogo()
  const agregar=(id,nombre,categoria,imagen)=>{
    datos.vegetales.push({id,nombre,categoria,activo:true})
    datos.cortes.push({id:'c'+id,vegetal_id:id,corte:categoria==='mix'?'Mix':'Picado',imagen})
    datos.precios.push({id:'r'+id,vegetal_id:id,peso:250,precio:1000,activo:true})
    datos.productos.push({id:'p'+id,vegetal_id:id,corte_id:'c'+id,precio_id:'r'+id,activo:true})
  }
  for(const [id,nombre] of [['8','Ajo'],['9','Apio'],['10','Batata'],['11','Berenjena'],['12','Cebolla'],['13','Cebolla de verdeo']]){
    agregar(id,nombre,'vegetal',nombre+'.webp')
  }
  agregar('14','Ensalada rusa','mix','rusa.webp')
  agregar('15','Tarta de espinaca','mix','tarta.webp')
  agregar('16','Morrón','vegetal','morron.webp')
  agregar('17','Zapallito','vegetal','zapallito.webp')
  agregar('18','Otro producto','mix','acelga.webp') // comparte foto con Inicio
  agregar('19','Otra mezcla','mix','rusa.webp') // comparte foto con otra mezcla
  const precio=(_,p,r)=>Number(r.precio)
  const inicio=productosCarrusel(datos,precio)
  const about=productosCarruselSobreNosotras(datos,precio)
  const idsInicio=new Set(inicio.map(p=>p.id))
  const fotosInicio=new Set(inicio.map(p=>p.imagen))
  assert.equal(inicio.length,8)
  assert.ok(about.every(p=>!idsInicio.has(p.id)&&!fotosInicio.has(p.imagen)))
  assert.ok(about.some(p=>p.id==='14'))
  assert.ok(about.some(p=>p.id==='16'))
  assert.equal(about[0].id,'14')
  assert.equal(about[1].id,'16')
  assert.equal(new Set(about.map(p=>p.imagen)).size,about.length)
  assert.ok(about.every(p=>!('precio' in p)))
})
test('Si no hay otras fotos, Sobre nosotras no repite las de Inicio', async () => {
  const { productosCarruselSobreNosotras }=await import('../src/utils/carrusel.js')
  assert.deepEqual(productosCarruselSobreNosotras(catalogo(),(_,p,r)=>Number(r.precio)),[])
})
test('Ambos carruseles usan el mismo marco 4:3 y recorte centrado que las tarjetas de la tienda', () => {
  const leer = ruta => readFileSync(new URL('../src/'+ruta,import.meta.url),'utf8')
  assert.match(leer('App.css'),/\.tienda-foto\s*\{[^}]*aspect-ratio:\s*4\s*\/\s*3/)
  for(const ruta of ['styles/portada-carrusel.css','styles/sobre-carrusel.css']){
    const css = leer(ruta)
    assert.match(css,/aspect-ratio:\s*4\s*\/\s*3/)
    assert.match(css,/object-fit:\s*cover/)
    assert.match(css,/object-position:\s*center/)
    assert.match(css,/position:\s*absolute;\s*inset:\s*0/)
    assert.match(css,/width:\s*100%;\s*height:\s*100%/)
    assert.doesNotMatch(css,/object-fit:\s*contain/)
  }
  assert.doesNotMatch(leer('styles/portada-carrusel.css'),/height:\s*clamp/)
})
