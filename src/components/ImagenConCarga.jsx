import { useEffect, useRef, useState } from 'react'
import IndicadorCarga from './IndicadorCarga'

// La clave reinicia el estado de carga cuando se cambia de presentación/foto.
export default function ImagenConCarga(props) {
  return <ImagenPendiente key={props.src ?? ''} {...props} />
}

function ImagenPendiente({ src, alt = '', loading, className = '', variante = 'relleno', onLoad, onError, ...props }) {
  const [estado, S] = useState(src ? 'cargando' : 'error')
  const ref = useRef(null)
  const resuelta = useRef(false)
  function terminar(ok, evento) {
    if (resuelta.current) return
    resuelta.current = true
    S(ok ? 'lista' : 'error')
    if (ok) onLoad?.(evento)
    else onError?.(evento)
  }
  // También cubre imágenes servidas desde la caché, si ya terminaron al montar.
  useEffect(() => {
    if (src && ref.current?.complete) terminar(ref.current.naturalWidth > 0)
  }, [src])
  return <span className={`ayy-imagen ayy-imagen--${variante} ${className}`} data-estado={estado} aria-busy={estado==='cargando'}>
    {src && estado !== 'error' && <img {...props} ref={ref} src={src} alt={alt} loading={loading}
      onLoad={e => terminar(true,e)} onError={e => terminar(false,e)}/>}
    {estado === 'cargando' && <span className="ayy-imagen-overlay"><IndicadorCarga compacto texto="" decorativo /></span>}
    {estado === 'error' && <span className="ayy-imagen-error">{alt ? 'Imagen no disponible' : '🌿'}</span>}
  </span>
}
