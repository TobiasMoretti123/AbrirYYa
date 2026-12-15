import {useEffect,useState} from 'react'
import MapaUbicacion from '../components/MapaUbicacion'
import {supabase} from '../services/supabase'
import {moneda} from '../services/productoService'
export default function ConfigEnvios(){
 const [c,S]=useState(null),[msg,M]=useState(''),[busy,B]=useState(false),[error,E]=useState(false)
 useEffect(()=>{let activo=true;supabase.from('config_envios').select('*').eq('id',true).single().then(({data,error})=>{if(!activo)return;if(error){E(true);M(error.message)}else S(data)});return ()=>{activo=false}},[])
 const change=(k,v)=>S(a=>({...a,[k]:v,...(k==='origen'?{origen_lat:null,origen_lng:null}:{})}))
 async function save(e){e.preventDefault();B(true);M('');E(false);try{
 if((c.habilitado||c.retiro)&&!c.origen.trim())throw Error('Ingresá la dirección de origen.')
 const values={origen_lat:c.origen_lat??null,origen_lng:c.origen_lng??null,origen:c.origen.trim(),habilitado:c.habilitado,retiro:c.retiro,base:Number(c.base),por_km:Number(c.por_km)}
 if(![values.base,values.por_km].every(Number.isFinite)||values.base<0||values.por_km<0||values.base>9999999999.99||values.por_km>9999999999.99)throw Error('Revisá las tarifas. Deben ser mayores o iguales a cero.')
 const {data,error}=await supabase.from('config_envios').update(values).eq('id',true).select('*').single();if(error)throw error;S(data);M('Configuración guardada')
 }catch(e){E(true);M(e.message)}finally{B(false)}}
 return <main className="contenido envio-admin"><h1>Configuración de envíos</h1><p>Administrá las tarifas y la zona de cobertura de Abrir Y Ya.</p>{c?<form className="envio-admin-form" onSubmit={save}>
 <fieldset disabled={busy} className="envio-panel"><legend>Origen de los envíos</legend><label>Dirección del emprendimiento<input required={c.habilitado||c.retiro} maxLength={240} placeholder="Calle, número, localidad y provincia" value={c.origen} onChange={e=>change('origen',e.target.value)}/></label><MapaUbicacion key={c.origen} value={c.origen_lat!=null?[c.origen_lat,c.origen_lng]:null} disabled={busy} onConfirm={p=>S(a=>({...a,origen_lat:p[0],origen_lng:p[1]}))}/>{c.origen_lat!=null&&<small>✓ Origen confirmado. Guardá la configuración.</small>}</fieldset>
 <fieldset disabled={busy} className="envio-panel"><legend>Tarifas</legend><div className="envio-direccion">{[['base','Tarifa base ($)'],['por_km','Precio por kilómetro ($)']].map(([k,l])=><label key={k}>{l}<input type="number" required step="0.01" min="0" max="9999999999.99" value={c[k]} onChange={e=>change(k,e.target.value)}/></label>)}</div><small>Tarifa base + precio por kilómetro de ida, calculado por calles.</small></fieldset>
 <section className="envio-panel envio-vista"><h2>Cobertura y envío gratuito</h2>
 <div><span>Cobertura de entrega</span><strong>Todo el AMBA</strong></div>
 <div><span>Envío gratis desde</span><strong>{moneda(50000)}</strong></div>
 <div><span>Zonas de la promoción</span><strong>Avellaneda, Lanús y CABA</strong></div>
 <small>El resto del AMBA paga según la distancia, independientemente del importe de la compra. La promoción se calcula sobre el subtotal luego de aplicar los descuentos.</small></section>
 <fieldset disabled={busy} className="envio-panel"><legend>Opciones adicionales</legend><label className="envio-check"><input type="checkbox" checked={c.habilitado} onChange={e=>change('habilitado',e.target.checked)}/> Habilitar envíos a domicilio</label><label className="envio-check"><input type="checkbox" checked={c.retiro} onChange={e=>change('retiro',e.target.checked)}/> Permitir retiro en el local</label><small>Las compras están disponibles las 24 horas.</small></fieldset>
 <section className="envio-panel envio-vista"><h2>Vista previa de tarifas</h2>{[1,5,10,20,30,50,75,100].map(d=><div key={d}><span>{d} km</span><strong>{moneda(Number(c.base)+Number(c.por_km)*d)}</strong></div>)}<small>Ejemplos de trayectos dentro del AMBA, sin aplicar la promoción.</small></section>
 <button className="envio-guardar" disabled={busy}>{busy?'Guardando…':'Guardar configuración'}</button></form>:!msg&&<p>Cargando configuración…</p>}<p className={error?'error':'envio-aviso'} role="status">{msg}</p></main>
}
