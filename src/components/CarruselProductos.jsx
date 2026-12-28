import IndicadorCarga from './IndicadorCarga'
import ImagenConCarga from './ImagenConCarga'
import { useEffect, useState } from 'react'
import { cargarCatalogo, imagenUrl, precioVigente } from '../services/productoService'
import { productosCarrusel, productosCarruselSobreNosotras } from '../utils/carrusel'

export default function CarruselProductos({ soloImagenes = false } = {}) {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [indice, setIndice] = useState(0)
  const [pausado, setPausado] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
  const [puntero, setPuntero] = useState(false)
  const [foco, setFoco] = useState(false)
  const [fallidas, setFallidas] = useState([])
  const [fotoLista, setFotoLista] = useState(null)
  const visibles = productos.filter(p => !fallidas.includes(p.imagen))
  const cantidad = visibles.length
  const actual = cantidad ? visibles[indice % cantidad] : null
  const rotando = cantidad > 1 && fotoLista === actual?.id && !pausado && !puntero && !foco

  useEffect(() => {
    let activo = true
    cargarCatalogo()
      .then(data => {
        if (activo) setProductos(
          soloImagenes ? productosCarruselSobreNosotras(data, precioVigente) : productosCarrusel(data, precioVigente)
        )
      })
      .catch(() => { if (activo) setProductos([]) })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [soloImagenes])

  useEffect(() => {
    if (!rotando) return
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') setIndice(i => (i + 1) % cantidad)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [rotando, cantidad])

  function cambiar(direccion) {
    if (cantidad > 1) setIndice(i => (i + direccion + cantidad) % cantidad)
  }

  const fotoActual = actual ? <ImagenConCarga key={actual.id} src={imagenUrl(actual.imagen)} alt={actual.nombre} onLoad={() => setFotoLista(actual.id)}
    onError={() => setFallidas(rutas => rutas.includes(actual.imagen) ? rutas : [...rutas, actual.imagen])} /> : null

  // En Sobre nosotras cumple una función ilustrativa: solamente fotografías.
  if (soloImagenes) return <div className="about-carrusel" aria-busy={cargando}
    onMouseEnter={() => setPuntero(true)} onMouseLeave={() => setPuntero(false)}>
    {fotoActual ?? <span className="about-carrusel-vacio">{cargando ? <IndicadorCarga texto="Cargando fotos…" /> : 'Fotos próximamente'}</span>}
  </div>

  return <section className="portada-carrusel" aria-label="Carrusel de productos" aria-roledescription="carrusel"
    onMouseEnter={() => setPuntero(true)} onMouseLeave={() => setPuntero(false)}
    onFocusCapture={() => setFoco(true)} onBlurCapture={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setFoco(false)
    }}>
    <div className="portada-carrusel-encabezado">
      <h2>Del catálogo a tu cocina</h2>
      {cantidad > 1 && <span className="portada-carrusel-contador">{indice % cantidad + 1} / {cantidad}</span>}
    </div>
    <div className="portada-carrusel-foto">
      {fotoActual ?? <div className="portada-carrusel-vacio">{cargando ? <IndicadorCarga texto="Cargando nuestros productos…" /> : <p>Descubrí nuestros vegetales y mezclas en el catálogo.</p>}</div>}
    </div>
    {actual && <div className="portada-carrusel-pie">
      <p className="portada-carrusel-nombre" aria-live={rotando ? 'off' : 'polite'}>{actual.nombre}</p>
      {cantidad > 1 && <div className="portada-carrusel-controles">
        <button type="button" onClick={() => cambiar(-1)} aria-label="Producto anterior" title="Anterior">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
        </button>
        <button type="button" onClick={() => setPausado(p => !p)}
          aria-label={pausado ? 'Reproducir carrusel' : 'Pausar carrusel'}
          title={pausado ? 'Reproducir' : 'Pausar'}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{pausado ? <path d="m9 5 11 7-11 7Z"/> : <path d="M9 5v14M15 5v14"/>}</svg>
        </button>
        <button type="button" onClick={() => cambiar(1)} aria-label="Producto siguiente" title="Siguiente">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
        </button>
      </div>}
    </div>}
  </section>
}
