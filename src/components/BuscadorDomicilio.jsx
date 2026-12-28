import IndicadorCarga from './IndicadorCarga'
import { useEffect, useRef, useState } from 'react'
import { buscarDirecciones, consultaValida, PROVINCIAS } from '../../supabase/functions/_shared/direcciones.mjs'

const inicial=value=>({calle:value?.busqueda?.calle??'',numero:value?.busqueda?.numero??'',provincia:value?.busqueda?.provincia??'06',departamento:value?.busqueda&&value.busqueda.provincia!=='02'?(value.direccion?.split(',').at(-2)?.trim()||''):''})

export default function BuscadorDomicilio({value,onChange,disabled=false}){
 const [q,setQ]=useState(()=>inicial(value)),[opciones,setOpciones]=useState([]),[cargando,B]=useState(false),[mensaje,M]=useState(''),[consultado,C]=useState(false)
 const [editando,E]=useState(!value?.direccion)
 const peticion=useRef(null)
 useEffect(()=>()=>{const anterior=peticion.current;peticion.current=null;anterior?.abort()},[])
 function actualizar(campo,valor){
  const anterior=peticion.current;peticion.current=null;anterior?.abort();B(false);C(false);M('');setOpciones([])
  setQ(a=>({...a,[campo]:valor,...(campo==='provincia'?{departamento:''}:{})}))
  if(value?.direccion)onChange(null)
 }
 async function buscar(){
  if(disabled||cargando||!consultaValida(q))return
  const controller=new AbortController();peticion.current?.abort();peticion.current=controller
  B(true);C(false);M('');setOpciones([])
  const timer=setTimeout(()=>controller.abort(),12000)
  try{
   const datos=await buscarDirecciones(q,{signal:controller.signal})
   if(peticion.current!==controller||controller.signal.aborted)return
   setOpciones(datos);C(true)
   if(!datos.length)M('No encontramos esa dirección. Revisá la calle, número y partido o guardala para coordinar con el vendedor.')
  }catch{
   if(peticion.current===controller){C(true);M('No pudimos buscar la dirección. Podés intentar nuevamente o guardarla sin verificar para coordinar.')}
  }finally{clearTimeout(timer);if(peticion.current===controller)B(false)}
 }
 function seleccionar(opcion){onChange({direccion:opcion.direccion,busqueda:opcion.busqueda});E(false);M('');setOpciones([])}
 function guardarManual(){
  const provincia=PROVINCIAS.find(([id])=>id===q.provincia)?.[1]
  onChange({direccion:[q.calle.trim()+' '+Number(q.numero),q.departamento.trim(),provincia].filter(Boolean).join(', '),busqueda:null});E(false);M('');setOpciones([])
 }
 return <div className="buscador-domicilio">
  {!editando&&value?.direccion?<div className="domicilio-confirmado">
   <div><small>{value.busqueda?'Dirección seleccionada':'Dirección sin verificar'}</small><strong>{value.direccion}</strong></div>
   <button type="button" disabled={disabled} onClick={()=>{E(true);onChange(null);C(false);M('')}}>Cambiar</button>
  </div>:<>
   <div className="domicilio-campos" onKeyDown={e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();buscar()}}}>
    <label>Provincia<select value={q.provincia} disabled={disabled} onChange={e=>actualizar('provincia',e.target.value)}>{PROVINCIAS.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
    {q.provincia!=='02'&&<label>Partido / departamento<input type="text" maxLength={120} value={q.departamento} disabled={disabled} placeholder="Ej.: Avellaneda" onChange={e=>actualizar('departamento',e.target.value)}/></label>}
    <div className="domicilio-calle-altura">
     <label>Calle<input type="text" maxLength={150} value={q.calle} disabled={disabled} placeholder="Nombre de la calle" onChange={e=>actualizar('calle',e.target.value)}/></label>
     <label>Número<input type="text" inputMode="numeric" maxLength={6} value={q.numero} disabled={disabled} placeholder="Altura" onChange={e=>actualizar('numero',e.target.value.replace(/[^0-9]/g,''))}/></label>
    </div>
   </div>
   <button type="button" className="buscar-direccion-btn" disabled={disabled||cargando||!consultaValida(q)} onClick={buscar}>{cargando?<IndicadorCarga compacto texto="Buscando dirección…"/>:'Buscar dirección'}</button>
   {mensaje&&<p role="status" className="domicilio-aviso">{mensaje}</p>}
   {!!opciones.length&&<div className="domicilio-resultados" role="group" aria-label="Direcciones encontradas"><small>Elegí tu domicilio</small>{opciones.map(o=><button key={o.clave} type="button" disabled={disabled} onClick={()=>seleccionar(o)}>{o.direccion}<span aria-hidden="true">›</span></button>)}</div>}
   {consultado&&consultaValida(q)&&<button type="button" className="domicilio-manual" disabled={disabled} onClick={guardarManual}>No aparece mi dirección · guardar sin verificar</button>}
   <small>La búsqueda usa datos públicos de Georef. Las coordenadas son aproximadas.</small>
  </>}
 </div>
}
