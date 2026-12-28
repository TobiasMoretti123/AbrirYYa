import IndicadorCarga from './IndicadorCarga'
import { useState } from 'react'
import BuscadorDomicilio from './BuscadorDomicilio'

export default function DomicilioEditor({value,onSave,onCancel,alternativo=false}){
 const [seleccion,S]=useState(value.direccion?{direccion:value.direccion,busqueda:value.domicilioBusqueda??null}:null)
 const [ref,R]=useState(value.referencias||''),[busy,B]=useState(false),[msg,M]=useState(''),[habitual,H]=useState(!alternativo)
 async function guardar(){
  if(!seleccion?.direccion||busy)return
  B(true);M('')
  try{await onSave({direccion:seleccion.direccion,domicilioBusqueda:seleccion.busqueda,referencias:ref.trim()},habitual)}
  catch{M('No pudimos guardar el domicilio. Intentá nuevamente.')}finally{B(false)}
 }
 return <section className="domicilio-editor">
  <BuscadorDomicilio value={seleccion} onChange={S} disabled={busy}/>
  <label>Piso, departamento o referencias (opcional)<input value={ref} maxLength={300} onChange={e=>R(e.target.value)} disabled={busy}/></label>
  {alternativo&&<label className="envio-check"><input type="checkbox" checked={habitual} onChange={e=>H(e.target.checked)} disabled={busy}/> Guardar como mi domicilio habitual</label>}
  {msg&&<p role="alert" className="error">{msg}</p>}
  <div className="perfil-acciones"><button className="envio-guardar" type="button" disabled={busy||!seleccion?.direccion} onClick={guardar}>{busy?<IndicadorCarga compacto texto="Guardando…"/>:'Guardar domicilio'}</button><button type="button" disabled={busy} onClick={onCancel}>Cancelar</button></div>
 </section>
}
