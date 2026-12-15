import {useEffect,useRef,useState} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
export default function MapaUbicacion({value,onConfirm,centro,disabled=false}) {
 const host=useRef(null),map=useRef(null),marker=useRef(null),live=useRef(true)
 const [point,P]=useState(value??null),[msg,M]=useState('')
 const initial=useRef(value??centro??[-34.662,-58.365])
 useEffect(()=>{live.current=true;const m=L.map(host.current).setView(initial.current,15);map.current=m
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:19}).addTo(m)
 const icon=L.divIcon({className:'envio-pin',html:'<span></span>',iconSize:[28,36],iconAnchor:[14,34]})
 const pin=L.marker(initial.current,{icon,draggable:true}).addTo(m);marker.current=pin
 const choose=e=>{const p=e.latlng??pin.getLatLng();pin.setLatLng(p);P([p.lat,p.lng])};m.on('click',choose);pin.on('dragend',choose)
 const timer=setTimeout(()=>m.invalidateSize(),100);return()=>{live.current=false;clearTimeout(timer);m.remove();map.current=null;marker.current=null}},[])
 function gps(){if(!navigator.geolocation){M('GPS no disponible. Elegí el punto en el mapa.');return}M('Buscando ubicación…');navigator.geolocation.getCurrentPosition(({coords})=>{if(!live.current)return;const p=[coords.latitude,coords.longitude];P(p);marker.current?.setLatLng(p);map.current?.setView(p,17);M('Verificá que el marcador esté en el domicilio.')},()=>{if(live.current)M('No se pudo obtener tu ubicación. Seleccioná el punto manualmente.')},{enableHighAccuracy:true,timeout:12000})}
 return <section className="envio-mapa-panel"><h3>Confirmá tu ubicación</h3><p>Mové el marcador o tocá el mapa para indicar el domicilio exacto.</p><div ref={host} className="envio-mapa" aria-label="Mapa de ubicación"/><p role="status">{msg}</p><button type="button" disabled={disabled||!point} onClick={()=>onConfirm(point)}>Confirmar ubicación</button><button type="button" disabled={disabled} className="envio-gps" onClick={gps}>Utilizar mi ubicación actual</button></section>
}
