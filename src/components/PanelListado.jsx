import { useEffect, useRef } from 'react'

// Los filtros y el contador quedan fuera del área desplazable. Las tablas
// conservan sus filas y sus controles originales, incluso en pantallas chicas.
export default function PanelListado({ controles, resumen, etiqueta, reiniciar, children }) {
  const lista = useRef(null)
  useEffect(() => { if (lista.current) lista.current.scrollTop = 0 }, [reiniciar])
  return <div className="admin-listado">
    <div className="admin-listado-controles">{controles}</div>
    <div ref={lista} className="admin-listado-scroll" role="region" aria-label={etiqueta} tabIndex={0}>
      {children}
    </div>
    <div className="admin-listado-pie" role="status">{resumen}</div>
  </div>
}
