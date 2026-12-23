import { useState } from 'react'
import { formatearNumero } from '../utils/validaciones'

export default function TelefonoField({codigoArea,numeroTelefono,onArea,onNumero,disabled=false}){
  const [enFoco,F]=useState(false)
  return <div className="telefono-grupo telefono-compuesto" role="group" aria-label="Celular argentino">
    <span className="telefono-prefijo" aria-label="Prefijo fijo de celular argentino">+54 9</span>
    <input type="tel" placeholder="11" aria-label="Código de área" value={codigoArea}
      onChange={e=>onArea(e.target.value.replace(/\D/g,'').slice(0,4))} inputMode="numeric" autoComplete="tel-area-code" required disabled={disabled}/>
    <input type="tel" placeholder="1234-5678" aria-label="Número de teléfono" value={enFoco?numeroTelefono:formatearNumero(numeroTelefono)}
      onFocus={()=>F(true)} onBlur={()=>F(false)} onChange={e=>onNumero(e.target.value.replace(/\D/g,'').slice(0,8))}
      inputMode="numeric" autoComplete="tel-local" required disabled={disabled}/>
  </div>
}
