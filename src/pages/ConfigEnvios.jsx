import Modal, { AccionesModal } from '../components/Modal'
import { useEffect, useState } from 'react'
import MapaUbicacion from '../components/MapaUbicacion'
import { supabase } from '../services/supabase'
import { moneda } from '../services/productoService'

const MAX_IMPORTE = 9999999999.99

export default function ConfigEnvios({ onBusyChange, onDirtyChange }) {
  const [config, setConfig] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [intento, reintentar] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [verMapa, setVerMapa] = useState(false)
  const [confirmarRecarga, setConfirmarRecarga] = useState(false)

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')
    supabase.from('config_envios').select('*').eq('id', true).single()
      .then(({ data, error }) => {
        if (!activo) return
        if (error || !data) {
          setError('No pudimos cargar la configuración de envíos. Intentá nuevamente.')
        } else {
          setConfig(data)
          onDirtyChange?.(false)
        }
      })
      .catch(() => {
        if (activo) setError('No pudimos conectarnos. Intentá nuevamente.')
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => { activo = false }
  }, [intento, onDirtyChange])

  function cambiar(campo, valor) {
    setConfig(actual => ({
      ...actual,
      [campo]: valor,
      ...(campo === 'origen' ? { origen_lat: null, origen_lng: null } : {}),
    }))
    if (campo === 'origen') setVerMapa(false)
    onDirtyChange?.(true)
    setMensaje('')
    setError('')
  }

  function confirmarOrigen(punto) {
    setConfig(actual => ({ ...actual, origen_lat: punto[0], origen_lng: punto[1] }))
    setVerMapa(false)
    onDirtyChange?.(true)
    setMensaje('')
  }

  async function guardar(e) {
    e.preventDefault()
    if (!config || guardando) return
    setGuardando(true)
    onBusyChange?.(true)
    setMensaje('')
    setError('')
    try {
      const origen = config.origen.trim()
      if ((config.habilitado || config.retiro) && !origen) throw new Error('Ingresá la dirección de origen.')
      const importes = [config.base, config.por_km, config.gratis_desde]
      if (importes.some(v => v === null || v === '' || !Number.isFinite(Number(v)) || Number(v) < 0 || Number(v) > MAX_IMPORTE)
          || Number(config.gratis_desde) <= 0) {
        throw new Error('Revisá las tarifas. El mínimo de envío gratuito debe ser mayor a cero.')
      }

      const values = {
        origen,
        origen_lat: config.origen_lat ?? null,
        origen_lng: config.origen_lng ?? null,
        habilitado: config.habilitado,
        retiro: config.retiro,
        base: Number(config.base),
        por_km: Number(config.por_km),
        gratis_desde: Number(config.gratis_desde),
      }

      // No sobrescribir cambios hechos por otro administrador mientras se editaba.
      const { data, error } = await supabase.from('config_envios')
        .update(values).eq('id', true).eq('version', config.version).select('*').maybeSingle()
      if (error) throw new Error('No se pudo guardar la configuración. Intentá nuevamente.')
      if (!data) throw new Error('Otro administrador modificó la configuración. Volvé a cargarla e intentá nuevamente.')
      setConfig(data)
      onDirtyChange?.(false)
      setMensaje('Configuración guardada. Las nuevas cotizaciones usarán estos valores.')
    } catch (err) {
      setError(err.message || 'No pudimos guardar la configuración.')
    } finally {
      setGuardando(false)
      onBusyChange?.(false)
    }
  }

  if (cargando) return <p role="status">Cargando configuración…</p>
  if (!config) return <section className="envio-admin integrado">
    <p className="error" role="alert">{error}</p>
    <button type="button" onClick={() => reintentar(n => n + 1)}>Reintentar</button>
  </section>

  return <section className="envio-admin integrado" aria-label="Configuración de envíos">
    <form className="envio-admin-form" onSubmit={guardar}>
      <fieldset className="envio-panel" disabled={guardando}>
        <legend>Tarifas de entrega</legend>
        <div className="envio-direccion">
          <label>Tarifa base ($)
            <input type="number" required min="0" max={MAX_IMPORTE} step="0.01" value={config.base} onChange={e => cambiar('base', e.target.value)} />
          </label>
          <label>Precio por kilómetro ($)
            <input type="number" required min="0" max={MAX_IMPORTE} step="0.01" value={config.por_km} onChange={e => cambiar('por_km', e.target.value)} />
          </label>
        </div>
        <small>Tarifa base + recorrido de ida por calles × precio por kilómetro.</small>
        <label>Dirección de origen
          <input required={config.habilitado || config.retiro} maxLength={240} value={config.origen} placeholder="Calle, número, localidad y provincia" onChange={e => cambiar('origen', e.target.value)} />
        </label>
        <div className="envio-origen-acciones">
          <small>{config.origen_lat != null && config.origen_lng != null ? '✓ Ubicación de origen confirmada' : 'Podés confirmar el origen exacto en el mapa.'}</small>
          <button type="button" aria-expanded={verMapa} onClick={() => setVerMapa(v => !v)}>{verMapa ? 'Ocultar mapa' : config.origen_lat != null ? 'Cambiar ubicación' : 'Seleccionar en el mapa'}</button>
        </div>
        {verMapa && <MapaUbicacion value={config.origen_lat != null && config.origen_lng != null ? [config.origen_lat, config.origen_lng] : null} disabled={guardando} onConfirm={confirmarOrigen} />}
        <label className="envio-check"><input type="checkbox" checked={config.habilitado} onChange={e => cambiar('habilitado', e.target.checked)} /> Habilitar envíos a domicilio</label>
        <label className="envio-check"><input type="checkbox" checked={config.retiro} onChange={e => cambiar('retiro', e.target.checked)} /> Permitir retiro en el local</label>
      </fieldset>

      <fieldset className="envio-panel envio-politica" disabled={guardando}>
        <legend>Política de envíos</legend>
        <div className="envio-politica-fila"><span>Cobertura</span><strong>Todo el AMBA</strong></div>
        <label>Envío gratuito desde ($)
          <input type="number" required min="0.01" max={MAX_IMPORTE} step="0.01" value={config.gratis_desde ?? ''} onChange={e => cambiar('gratis_desde', e.target.value)} />
        </label>
        <div className="envio-politica-fila"><span>Zonas de la promoción</span><strong>Avellaneda, Lanús y CABA</strong></div>
        <small>El mínimo se calcula sobre los productos después de descuentos. En el resto del AMBA siempre se cobra según la distancia. Las compras están disponibles las 24 horas.</small>
      </fieldset>

      <details className="envio-panel envio-vista envio-vista-plegable">
        <summary>Vista previa de tarifas sin promoción</summary>
        {[1, 5, 10, 20, 30, 50, 75, 100].map(d => <div key={d}><span>{d} km</span><strong>{moneda(Number(config.base) + Number(config.por_km) * d)}</strong></div>)}
      </details>
      {error && <p className="error" role="alert">{error}</p>}
      {mensaje && <p className="envio-aviso" role="status">{mensaje}</p>}
      <div className="envio-config-acciones">
        <button type="button" disabled={guardando} onClick={() => setConfirmarRecarga(true)}>Recargar valores</button>
        <button type="submit" className="envio-guardar" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar configuración'}</button>
      </div>
    </form>
    {confirmarRecarga && <Modal titulo="Recargar configuración" size="chico" onClose={()=>setConfirmarRecarga(false)} alert
      footer={<AccionesModal onClose={()=>setConfirmarRecarga(false)} texto="Recargar valores" onConfirm={()=>{setConfirmarRecarga(false);setConfig(null);setVerMapa(false);setMensaje('');reintentar(n=>n+1)}}/>}>
      <p>Se descartarán los cambios sin guardar. ¿Volver a cargar los valores guardados?</p>
    </Modal>}
  </section>
}
