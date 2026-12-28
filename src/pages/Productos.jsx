import ImagenConCarga from '../components/ImagenConCarga'
import IndicadorCarga from '../components/IndicadorCarga'
import { clavePresentacion, etiquetaPresentacion, unidadPresentacion } from '../utils/presentaciones'
import { useEffect, useMemo, useRef, useState } from 'react'
import Modal from '../components/Modal'
import { cargarCatalogo, imagenUrl, moneda, precioVigente } from '../services/productoService'
import { mensajeError } from '../utils/mensajesError'
import {
  agruparTienda, filtrarTienda, ordenarVariantes, varianteInicial, varianteAlCambiarCorte,
  cantidadValida, importeCantidad, cantidadRestanteCarrito, avisoProductoAgregado, MAX_CANTIDAD
} from '../utils/tienda'
import '../styles/tienda-avisos.css'

function FotoProducto({ ruta, nombre, referencia }) {
  const [fallo,setFallo] = useState(false)
  const [ampliada,setAmpliada] = useState(false)
  if (!ruta || fallo) return <div className="tienda-foto"><div className="tienda-foto-vacia">Imagen próximamente</div></div>
  const src = imagenUrl(ruta)
  return <>
    <button type="button" className="tienda-foto tienda-foto-ampliable" aria-label={`Ver foto completa de ${nombre}`} aria-haspopup="dialog" title="Ver foto completa" onClick={()=>setAmpliada(true)}>
      <ImagenConCarga src={src} alt={nombre} loading="lazy" onError={()=>{setFallo(true);setAmpliada(false)}}/>
      {referencia && <small className="tienda-foto-referencia">Foto de referencia</small>}
    </button>
    {ampliada && <Modal titulo={nombre} size="ancho" className="tienda-foto-modal" onClose={()=>setAmpliada(false)}
      footer={<button type="button" className="modal-btn-primario" onClick={()=>setAmpliada(false)}>Cerrar</button>}>
      <ImagenConCarga src={src} alt={nombre} variante="detalle"/>
      {referencia && <p className="tienda-foto-nota">Foto de referencia de otro corte del mismo producto.</p>}
    </Modal>}
  </>
}

// El detalle vive en un diálogo, fuera del flujo del grid: no cambia
// la altura de la tarjeta, incluso con listas de ingredientes largas.
export function IngredientesMezcla({vegetal}){
  const [abierto,A]=useState(false)
  return <>
    <button type="button" className="tienda-ingredientes-btn" aria-haspopup="dialog" onClick={()=>A(true)}>
      Ingredientes <span aria-hidden="true">›</span>
    </button>
    {abierto&&<Modal titulo={`Ingredientes · ${vegetal.nombre}`} size="chico" className="tienda-ingredientes-modal" onClose={()=>A(false)}
      footer={<button type="button" className="modal-btn-primario" onClick={()=>A(false)}>Cerrar</button>}>
      <p className="tienda-ingredientes-texto">{vegetal.ingredientes?.trim()||'Mezcla de vegetales'}</p>
    </Modal>}
  </>
}

export function ProductoCard({ vegetal, variantes, onAgregar, carrito = [], preferirOferta = false, ocupado = false }) {
  const inicial = varianteInicial(variantes,preferirOferta)
  const [corteId,setCorteId] = useState(inicial?.c.id ?? '')
  const [peso,setPeso] = useState(clavePresentacion(inicial?.r))
  const [edicion,setEdicion] = useState(null)
  const mix = vegetal.categoria === 'mix'
  const ordenadas = ordenarVariantes(variantes)
  const cortes = [...new Map(ordenadas.map(v=>[v.c.id,v.c])).values()]
  const corte = cortes.find(c=>c.id===corteId) ?? cortes[0]
  const presentaciones = ordenadas.filter(v=>v.c.id===corte?.id)
  const seleccionado = presentaciones.find(v=>clavePresentacion(v.r)===peso) ?? presentaciones[0]
  const existente = carrito.find(p=>p.id===seleccionado?.p.id)
  const idsVariantes = new Set(variantes.map(v=>v.p.id))
  const unidadesGuardadas = carrito.filter(p=>idsVariantes.has(p.id)).reduce((s,p)=>s+p.cantidad,0)
  const cantidad = edicion && edicion.id===seleccionado?.p.id ? edicion.valor : 1
  const restantes = onAgregar ? cantidadRestanteCarrito(carrito,seleccionado?.p.id) : MAX_CANTIDAD
  const valida = cantidadValida(cantidad) && Number(cantidad)<=restantes
  const total = seleccionado && valida ? importeCantidad(seleccionado.r.precio,cantidad) : null
  const antes = seleccionado && valida ? importeCantidad(seleccionado.r.base,cantidad) : null
  const descuento = seleccionado?.r.base > seleccionado?.r.precio
  const ofertaDisponible = variantes.some(v=>v.r.base>v.r.precio)
  const fotoReferencia = !corte?.imagen
  const foto = corte?.imagen || cortes.find(c=>c.imagen)?.imagen
  const actualizarCantidad = valor => setEdicion({id:seleccionado?.p.id,valor})
  const cambiarCorte = id => {
    const variante = varianteAlCambiarCorte(variantes,id,clavePresentacion(seleccionado?.r))
    setCorteId(id); setPeso(clavePresentacion(variante?.r)); setEdicion(null)
  }
  const guardar = () => {
    if (seleccionado && valida && !ocupado && onAgregar(seleccionado,Number(cantidad)) !== false) {
      // Volver al corte/presentación sugeridos y a 1 unidad; el carrito queda intacto.
      setCorteId(inicial?.c.id ?? '')
      setPeso(clavePresentacion(inicial?.r))
      setEdicion(null)
    }
  }
  return <article className="tienda-card">
    <div className="tienda-imagen">
      <FotoProducto key={foto ?? 'sin-foto'} ruta={foto} nombre={`${vegetal.nombre}${corte&&!fotoReferencia&&!mix?` · ${corte.corte}`:''}`} referencia={fotoReferencia}/>
      {ofertaDisponible && <span className="tienda-oferta">{descuento ? `−${seleccionado.r.descuento}%` : 'En oferta'}</span>}
      {unidadesGuardadas>0 && <span className="tienda-en-carrito">{unidadesGuardadas} en carrito</span>}
    </div>
    <div className="tienda-card-contenido">
      <div className="tienda-card-titulo"><h2>{vegetal.nombre}</h2>{mix&&<span className="tienda-tipo">Mezcla</span>}</div>
      <div className="tienda-presentacion">
        {mix ? <IngredientesMezcla vegetal={vegetal}/> :
          <label>Corte<select value={corte?.id ?? ''} disabled={ocupado || cortes.length<=1} onChange={e=>cambiarCorte(e.target.value)}>{cortes.map(c=><option key={c.id} value={c.id}>{c.corte}</option>)}</select></label>}
        <label>{unidadPresentacion(seleccionado?.r)==='personas'?'Personas':'Peso'}<select value={clavePresentacion(seleccionado?.r)} disabled={ocupado || presentaciones.length<=1} onChange={e=>{setPeso(e.target.value);setEdicion(null)}}>{presentaciones.map(v=><option key={v.p.id} value={clavePresentacion(v.r)}>{etiquetaPresentacion(clavePresentacion(v.r))}{v.r.base>v.r.precio?' · Oferta':''}</option>)}</select></label>
      </div>
      {onAgregar && <div className="tienda-cantidad-fila">
        <span>Cantidad a agregar</span>
        <div className="tienda-cantidad" role="group" aria-label={`Cantidad de ${vegetal.nombre}`}>
          <button type="button" aria-label={`Restar una unidad de ${vegetal.nombre}`} disabled={ocupado || restantes===0 || Number(cantidad)<=1} onClick={()=>actualizarCantidad(Math.max(1,Math.min(restantes,Math.trunc(Number(cantidad)||1)-1)))}>−</button>
          <input type="number" min="1" max={Math.max(1,restantes)} step="1" inputMode="numeric" aria-label={`Cantidad de ${vegetal.nombre}`} disabled={ocupado || restantes===0} value={cantidad} onChange={e=>actualizarCantidad(e.target.value)}/>
          <button type="button" aria-label={`Sumar una unidad de ${vegetal.nombre}`} disabled={ocupado || restantes===0 || Number(cantidad)>=restantes} onClick={()=>actualizarCantidad(Math.max(1,Math.min(restantes,Math.trunc(Number(cantidad)||0)+1)))}>+</button>
        </div>
      </div>}
      {onAgregar && variantes.length>1 && existente && <small className="tienda-variante-en-carrito">{existente.cantidad} de esta presentación en el carrito</small>}
      <div className="tienda-precio" aria-live="polite">
        <div className="tienda-precio-unitario">{seleccionado ? <>{descuento&&<del>{moneda(seleccionado.r.base)}</del>}<span>{moneda(seleccionado.r.precio)} / unidad</span></> : 'Sin precio disponible'}</div>
        <div className="tienda-total-card"><span>{onAgregar?'Subtotal a agregar':'Precio'}</span><strong>{total==null?'—':moneda(total)}</strong></div>
        {descuento && valida && <small className="tienda-ahorro">Ahorrás {moneda(antes-total)}</small>}
        {onAgregar && !valida && <small className="tienda-error-cantidad">{restantes===0?'Límite alcanzado. Editá el carrito.':`Ingresá de 1 a ${restantes} ${restantes===1?'unidad':'unidades'}.`}</small>}
      </div>
      {onAgregar && <button type="button" className="tienda-agregar" disabled={!seleccionado || !valida || ocupado} onClick={guardar}>
        + Agregar al carrito
      </button>}
    </div>
  </article>
}

export default function Productos({ onAgregar, carrito = [], ocupado = false }) {
  const [data,setData] = useState(null)
  const [error,setError] = useState('')
  const [busqueda,setBusqueda] = useState('')
  const [categoria,setCategoria] = useState('todos')
  const [intento,setIntento] = useState(0)
  const lista = useRef(null)
  const [aviso,setAviso]=useState(null)
  const temporizador=useRef(null)
  useEffect(()=>()=>clearTimeout(temporizador.current),[])
  function agregarConAviso(variante,cantidad){
    const exito=onAgregar(variante,cantidad)!==false
    clearTimeout(temporizador.current)
    if(exito){
      setAviso({...avisoProductoAgregado(variante,cantidad),tipo:'exito'})
    }else{
      setAviso({tipo:'error',titulo:'No se pudo agregar el producto',detalle:cantidadRestanteCarrito(carrito,variante.p.id)<cantidad?'Revisá el límite de unidades en el carrito.':'Intentá nuevamente.'})
    }
    temporizador.current=setTimeout(()=>setAviso(null),exito?2000:4000)
    return exito
  }
  useEffect(()=>{
    let activo=true
    setError('')
    cargarCatalogo().then(c=>{if(activo)setData(c)}).catch(err=>{if(activo)setError(mensajeError(err,'productos'))})
    return ()=>{activo=false}
  },[intento])
  useEffect(()=>{if(lista.current)lista.current.scrollTop=0},[busqueda,categoria])
  const grupos = useMemo(()=>agruparTienda(data,precioVigente),[data])
  const visibles = filtrarTienda(grupos,busqueda,categoria)
  return <main className="contenido gestion-catalogo tienda-pagina">
    {onAgregar&&<div className="tienda-aviso-region" role="status" aria-live="polite" aria-atomic="true">
      {aviso&&<div className={`tienda-aviso-flotante tienda-aviso-${aviso.tipo}`}>
        <span className="tienda-aviso-icono" aria-hidden="true">{aviso.tipo==='exito'?'✓':'!'}</span>
        <div>{aviso.tipo==='exito'&&<small>Agregado al carrito</small>}<strong>{aviso.titulo}</strong><span>{aviso.detalle}</span></div>
      </div>}
    </div>}
    <div className="tienda-titulo"><div><h1>{onAgregar ? 'Comprar' : 'Productos'}</h1><p>Vegetales y mezclas listas para cocinar.</p></div>
    </div>
    <div className="tienda-barra">
      <label className="tienda-busqueda"><span className="tienda-sr">Buscar productos</span><input type="search" placeholder="Buscá un vegetal o mezcla…" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/></label>
      <div className="tienda-categorias" role="group" aria-label="Filtrar catálogo">
        {[['todos','Todos'],['vegetal','Vegetales'],['mix','Mezclas listas para cocinar'],['ofertas','Ofertas']].map(([id,texto])=><button type="button" key={id} aria-pressed={categoria===id} onClick={()=>setCategoria(id)}>{texto}</button>)}
      </div>
      {data && <span className="tienda-conteo">{visibles.length} productos</span>}
    </div>
    {error ? <div className="tienda-vacio"><p role="alert">{error}</p><button type="button" onClick={()=>setIntento(n=>n+1)}>Reintentar</button></div>
      : !data ? <div className="ayy-carga-panel"><IndicadorCarga texto="Cargando catálogo…" /></div>
      : <div className="tienda-scroll" ref={lista} role="region" aria-label="Catálogo de productos" tabIndex={0}>
        {visibles.length ? <div className="tienda-grid">{visibles.map(({vegetal,variantes})=>
          <ProductoCard key={`${vegetal.id}-${categoria==='ofertas'?'oferta':'normal'}`} {...{vegetal,variantes,carrito,ocupado}} onAgregar={onAgregar?agregarConAviso:undefined} preferirOferta={categoria==='ofertas'}/>
        )}</div> : <p className="tienda-vacio">No encontramos productos con esos filtros.</p>}
      </div>}
  </main>
}
