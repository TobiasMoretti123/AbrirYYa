import '../styles/carga.css'

/** Estado visual ligado a una operación real. No bloquea otras pantallas. */
export default function IndicadorCarga({ texto = 'Cargando…', compacto = false, decorativo = false }) {
  return <span className={`ayy-carga${compacto ? ' ayy-carga--compacta' : ''}`} {...(decorativo ? {'aria-hidden':true} : {role:'status'})}>
    <span className="ayy-carga-rueda" aria-hidden="true"><span>🌱</span></span>
    {texto && <span className="ayy-carga-texto">{texto}</span>}
  </span>
}
