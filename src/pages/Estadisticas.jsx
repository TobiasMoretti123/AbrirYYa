import IndicadorCarga from '../components/IndicadorCarga'
import { useEffect, useState } from 'react'
import GraficoRanking from '../components/GraficoRanking'
import { cargarEstadisticas } from '../services/estadisticaService'
const unidades = new Intl.NumberFormat('es-AR')
const pesos = new Intl.NumberFormat('es-AR', {style:'currency',currency:'ARS'})
const graficos = [
  { clave:'productos', titulo:'Productos más vendidos', descripcion:'Top 5 por unidades vendidas, sumando cortes y presentaciones.', formato:v=>unidades.format(v)+' u.', color:'#829653' },
  { clave:'clientes', titulo:'Clientes que más compraron', descripcion:'Top 5 por importe acumulado de compras entregadas.', formato:v=>pesos.format(v), color:'#3e542b' },
]
export default function Estadisticas() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [cargando, setCargando] = useState(true)
  useEffect(()=>{
    let activo=true
    cargarEstadisticas().then(d=>{if(activo)setDatos(d)}).catch(()=>{if(activo)setError('No pudimos cargar las estadísticas. Verificá que la actualización de Supabase esté instalada e intentá nuevamente.')}).finally(()=>{if(activo)setCargando(false)})
    return ()=>{activo=false}
  },[revision])
  return <main className="contenido estadisticas-panel">
    <div className="estadisticas-cabecera"><div><h1>Estadísticas</h1><p>Conocé el rendimiento de tu negocio.</p></div><button type="button" disabled={cargando} onClick={()=>{setCargando(true);setError('');setRevision(v=>v+1)}}>Actualizar estadísticas</button></div>
    <p>Historial completo · Solo pedidos entregados</p>
    {cargando && <div className="ayy-carga-panel"><IndicadorCarga texto="Cargando estadísticas…" /></div>}
    {error && <p className="error" role="alert">{error}</p>}
    {!cargando && !error && datos && <div className="estadisticas-grid">{graficos.map(({clave,...props})=><GraficoRanking key={clave} {...props} datos={datos[clave] ?? []}/>)}</div>}
    <div className="estadisticas-reserva"><strong>Próximamente más estadísticas</strong><p>Espacio reservado para nuevos indicadores.</p></div>
  </main>
}
