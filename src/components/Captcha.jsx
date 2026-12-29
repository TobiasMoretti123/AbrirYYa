import {useCallback,useEffect,useRef,useState} from 'react'

const siteKey=(import.meta.env.VITE_TURNSTILE_SITE_KEY||'').trim()
let cargandoScript
function cargarTurnstile(){
  if(window.turnstile)return Promise.resolve(window.turnstile)
  if(!cargandoScript){
    cargandoScript=new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async=true;script.defer=true
      script.onload=()=>window.turnstile?resolve(window.turnstile):reject(new Error('Turnstile no disponible'))
      script.onerror=()=>reject(new Error('No se pudo cargar Turnstile'))
      document.head.appendChild(script)
    })
  }
  return cargandoScript
}

function Captcha({onToken}){
  const contenedor=useRef(null)
  const [error,E]=useState('')
  useEffect(()=>{
    let activo=true,widget=null,api=null
    cargarTurnstile().then(turnstile=>{
      if(!activo||!contenedor.current)return
      api=turnstile
      widget=api.render(contenedor.current,{
        sitekey:siteKey,theme:'auto',size:'flexible',
        callback:token=>{if(activo){E('');onToken(token)}},
        'expired-callback':()=>{if(activo)onToken('')},
        'error-callback':()=>{if(activo){onToken('');E('No pudimos completar la verificación. Intentá nuevamente.')}}
      })
    }).catch(()=>{if(activo){onToken('');E('No se pudo cargar la verificación. Revisá tu conexión o recargá la página.')}})
    return ()=>{activo=false;if(api&&widget!==null)api.remove(widget)}
  },[onToken])
  return <div className="captcha-auth"><div ref={contenedor}/>{error&&<p className="error" role="alert">{error}</p>}</div>
}

export function useCaptcha(){
  const [token,setToken]=useState('')
  const [intento,I]=useState(0)
  const reiniciar=useCallback(()=>{setToken('');I(n=>n+1)},[])
  return {token,listo:!siteKey||!!token,reiniciar,
    widget:siteKey?<Captcha key={intento} onToken={setToken}/>:null}
}
