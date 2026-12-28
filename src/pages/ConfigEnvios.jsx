import IndicadorCarga from '../components/IndicadorCarga'
import { useEffect, useRef, useState } from 'react'
import Modal, { AccionesModal } from '../components/Modal'
import { obtenerTarifasEnvio, actualizarTarifasEnvio } from '../services/tarifasEnvioService'
import { moneda } from '../services/productoService'
import { validarTarifas, mismosImportes, ejemploTarifa10Km, errorTarifas } from '../utils/tarifasEnvio'
import '../styles/tarifas-envio.css'

const campos = [
  ['base','Tarifa base (ARS)'],
  ['por_km','Precio por kilómetro (ARS)'],
  ['gratis_desde','Envío gratis desde (ARS)'],
]
const formulario = c => Object.fromEntries(campos.map(([id])=>[id,String(c[id])]))

export function TarifasEnvioModal({onClose,onGuardado}) {
  const [vigente,V]=useState(null),[form,F]=useState(null)
  const [cargando,C]=useState(true),[error,E]=useState(''),[ocupado,O]=useState(false)
  const [intento,I]=useState(0),[conflicto,K]=useState(false)
  const guardando=useRef(false)

  useEffect(()=>{
    let activo=true
    C(true);E('');K(false)
    obtenerTarifasEnvio().then(c=>{
      if(activo){V(c);F(formulario(c))}
    }).catch(err=>{if(activo)E(errorTarifas(err))})
      .finally(()=>{if(activo)C(false)})
    return()=>{activo=false}
  },[intento])

  const tarifas=validarTarifas(form)
  const cambiado=!!vigente&&!!tarifas&&!mismosImportes(tarifas,vigente)
  const ejemplo=ejemploTarifa10Km(tarifas)

  const cerrar=()=>{if(!guardando.current)onClose()}
  async function guardar(e){
    e.preventDefault()
    if(guardando.current||cargando||conflicto||!cambiado)return
    guardando.current=true;O(true);E('')
    try{
      await actualizarTarifasEnvio(form,vigente.version)
      onGuardado()
    }catch(err){
      E(errorTarifas(err))
      if(err?.code==='40001')K(true)
    }finally{guardando.current=false;O(false)}
  }
  function recargar(){
    if(guardando.current)return
    V(null);F(null);C(true);I(i=>i+1)
  }

  return <Modal titulo="Costos de envío" size="normal" className="tarifas-envio-modal" onClose={cerrar} busy={ocupado}
    onSubmit={guardar} noValidate error={error}
    footer={<AccionesModal onClose={cerrar} busy={ocupado} texto="Guardar tarifas" disabled={cargando||!cambiado||conflicto}/>}>
    {cargando?<IndicadorCarga texto="Cargando tarifas vigentes…" />:form&&vigente?<>
      <p>Actualizá los importes del envío a domicilio. Los pedidos ya realizados conservan su precio.</p>
      <div className="modal-dos-columnas tarifas-envio-campos">
        {campos.map(([id,label])=><label key={id} className={id==='gratis_desde'?'tarifa-promocion':''}>
          {label}<input name={id} type="text" inputMode="decimal" maxLength={13} required value={form[id]} disabled={ocupado||conflicto}
            onChange={e=>{F(f=>({...f,[id]:e.target.value}));E('')}}/>
          {id==='gratis_desde'&&<small>Solo en Avellaneda, Lanús y CABA.</small>}
        </label>)}
      </div>
      <div className="tarifas-envio-ejemplo">
        <div><strong>Ejemplo · envío de 10 km</strong><small>Tarifa base + 10 × precio por kilómetro</small></div>
        <strong className="tarifas-envio-importe">{ejemplo===null?'—':moneda(ejemplo)}</strong>
        {tarifas&&<small className="tarifas-envio-regla">En la zona promocional, las compras desde {moneda(tarifas.gratis_desde)} tienen envío gratis. En el resto del AMBA se cobra por distancia.</small>}
      </div>
      {!tarifas&&<p className="tarifas-envio-validacion" role="status">Ingresá importes válidos de hasta dos decimales. La tarifa base y el precio por km no pueden ser ambos cero; el mínimo promocional debe superar $ 0.</p>}
      <small>Al guardar, las cotizaciones anteriores deberán calcularse nuevamente.</small>
      {conflicto&&<button className="modal-btn-secundario" type="button" onClick={recargar}>Recargar tarifas vigentes</button>}
    </>:<button className="modal-btn-secundario" type="button" onClick={recargar}>Volver a cargar tarifas</button>}
  </Modal>
}

// Se integra sólo a Gestión de envíos de administradores. No altera
// los pedidos ni el mapa de cobertura.
export default function ConfigEnvios(){
  const [abierto,A]=useState(false),[mensaje,M]=useState('')
  return <div className="admin-listado-acciones tarifas-envio-acciones">
    {mensaje&&<span className="tarifas-envio-confirmacion" role="status">{mensaje}</span>}
    <button type="button" className="modal-btn-primario" aria-haspopup="dialog" onClick={()=>{M('');A(true)}}>Configurar costos de envío</button>
    {abierto&&<TarifasEnvioModal onClose={()=>A(false)} onGuardado={()=>{A(false);M('✓ Tarifas actualizadas')}}/>}
  </div>
}
