import IndicadorCarga from './components/IndicadorCarga'
import { mensajeError } from './utils/mensajesError'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { supabase, estadoRecuperacion, suscribirRecuperacion, finalizarRecuperacion } from './services/supabase'
import { cerrarSesionPassword } from './services/passwordService'
import { MENSAJE_PASSWORD_CAMBIADA } from './utils/passwords'
import RestablecerPassword from './components/RestablecerPassword'
import { obtenerPerfil, registrarCliente, iniciarSesion, cerrarSesion as cerrarSesionAuth } from './services/usuarioService'
import { crearUsuarioDesdePerfil } from './models/Usuario'
import Login from './components/Login'
import Registro from './components/Registro'
import Menu from './components/Menu'
import MenuVisitante from './components/MenuVisitante'
import PiePublico from './components/PiePublico'
import './styles/publico.css'
import Dashboard from './pages/Dashboard'
import GestionUsuarios from './pages/GestionUsuarios'
import Productos from './pages/Productos'
import SobreNosotros from './pages/SobreNosotros'
import GestionEnvios from './pages/GestionEnvios'
import GestionProductos from './pages/GestionProductos'
import Estadisticas from './pages/Estadisticas'
import './App.css'
import './styles/passwords.css'
import GestionComercial from './pages/GestionComercial'
import MiPerfil from './pages/MiPerfil'
import { actualizarPerfil } from './services/usuarioService'
import Carrito from './components/Carrito'
import { crearPedido } from './services/pedidoService'
import { agregarLineaCarrito, modificarCantidadCarrito } from './utils/tienda'

// Registro público por defecto; false permite ocultar temporalmente el formulario.
const registroPublico = import.meta.env.VITE_REGISTRO_PUBLICO !== 'false'

function App() {
  const recuperacion=useSyncExternalStore(suscribirRecuperacion,estadoRecuperacion)
  const [mensajeLogin,setMensajeLogin]=useState('')
  if(recuperacion.activa)return <RestablecerPassword usuarioId={recuperacion.usuarioId} onFinalizar={exito=>{
    setMensajeLogin(exito?MENSAJE_PASSWORD_CAMBIADA:'')
    finalizarRecuperacion()
  }}/>
  return <Aplicacion mensajeLogin={mensajeLogin} setMensajeLogin={setMensajeLogin}/>
}

function Aplicacion({mensajeLogin,setMensajeLogin}) {
  const [usuarioActual, setUsuarioActual] = useState(null)
  const [sesionCargada, setSesionCargada] = useState(false)
  const [mostrarRegistro, setMostrarRegistro] = useState(false)
  const [vistaVisitante,setVistaVisitante] = useState(mensajeLogin?'login':'inicio')
  const destinoIngreso = useRef('inicio')
  const [error, setError] = useState('')
  const [pagina, setPagina] = useState('inicio')

  const [carritos, setCarritos] = useState({})
  const [carritoAbierto, setCarritoAbierto] = useState(false)
  const [comprando, setComprando] = useState(false)
  const [errorCompra, setErrorCompra] = useState('')
  const [avisoCompra, setAvisoCompra] = useState('')
  const [solicitud, setSolicitud] = useState(null)
  const carrito = carritos[usuarioActual?.id] || []
  function cambiarCarrito(fn) {
    const id = usuarioActual.id
    setCarritos(a => ({...a, [id]: fn(a[id] || [])}))
    setSolicitud(null)
    setErrorCompra('')
    setAvisoCompra('')
  }
  function agregarProducto(v,cantidad) {
    if (comprando || !usuarioActual || usuarioActual.esAdministrador) return false
    const nuevo = agregarLineaCarrito(carrito,v,cantidad)
    if (nuevo === carrito) return false
    cambiarCarrito(a => agregarLineaCarrito(a,v,cantidad))
    return true
  }
  function cambiarCantidadProducto(id,cantidad) {
    if (comprando || !usuarioActual || usuarioActual.esAdministrador || modificarCantidadCarrito(carrito,id,cantidad)===carrito) return false
    cambiarCarrito(a=>modificarCantidadCarrito(a,id,cantidad))
    return true
  }
  function quitarProducto(id) {
    if (!comprando) cambiarCarrito(a=>a.filter(p=>p.id!==id))
  }
  async function comprar(cotizacion, metodo) {
    if(comprando || !carrito.length) return
    setComprando(true); setErrorCompra('')
    try {
      const clave=solicitud || crypto.randomUUID()
      setSolicitud(clave)
      await crearPedido(carrito,clave,cotizacion)
      cambiarCarrito(()=>[])
      setCarritoAbierto(false)
      setAvisoCompra(metodo==='coordinar'?'¡Pedido registrado! La entrega queda pendiente de coordinación.':'¡Pedido confirmado! Nos pondremos en contacto para coordinar la entrega.')
      if(metodo==='coordinar')setPagina('pedidos')
    } catch(err) {
      console.error('Error al confirmar pedido', {code:err?.code})
      setErrorCompra(err.message==='Precio actualizado'||err.message==='Producto no disponible'?'Un producto cambió de precio o disponibilidad. Quitalo del carrito y volvé a seleccionarlo desde el catálogo actualizado.':err.code==='PGRST202'?'El sistema de pedidos todavía no está disponible. Avisale al administrador.':['Cotización vencida o inválida','Cotización modificada','Configuración de envío modificada','Fuera de cobertura'].includes(err.message)?'La cotización ya no es válida. Volvé a calcular la entrega.':err.message==='Datos de entrega incompletos'?'Faltan datos de entrega en tu cuenta. Contactá al administrador.':'No pudimos confirmar el pedido. Intentá nuevamente sin modificar el carrito.')
    } finally {setComprando(false)}
  }

  async function guardarPerfil(datos) {
    const perfil=await actualizarPerfil({...usuarioActual,...datos})
    setUsuarioActual(crearUsuarioDesdePerfil(perfil))
  }

  const cargaPerfil = useRef(0)
  const cargarPerfil = useCallback(async (user) => {
    const peticion=++cargaPerfil.current
    if (!user) {
      setUsuarioActual(null)
      return
    }
    const perfil = await obtenerPerfil(user.id)
    if(peticion===cargaPerfil.current){
      setUsuarioActual(crearUsuarioDesdePerfil(perfil))
      setMostrarRegistro(false)
    }
  }, [])

  useEffect(() => {
    let activo = true
    let versionEvento = 0
    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!activo) return
      if (versionEvento>0) return
      if (sessionError) setError(mensajeError(sessionError, 'sesion'))
      try {
        await cargarPerfil(data.session?.user ?? null)
      } catch (err) {
        if(activo&&versionEvento===0){
          setError(mensajeError(err, 'perfil'))
          setUsuarioActual(null)
        }
      } finally {
        if (activo&&versionEvento===0) setSesionCargada(true)
      }
    }).catch(err => {
      if (activo && versionEvento===0) {
        setError(mensajeError(err, 'sesion'))
        setSesionCargada(true)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Diferimos la consulta para evitar ejecutar operaciones de red dentro del callback de Auth.
      const version=++versionEvento
      if (!session) {
        ++cargaPerfil.current
        if(activo){setUsuarioActual(null);setPagina('inicio');setSesionCargada(true)}
        return
      }
      setTimeout(() => {
        if (!activo || version!==versionEvento)return
        cargarPerfil(session.user).catch(err=>{
          if(activo&&version===versionEvento){setUsuarioActual(null);setVistaVisitante('login');setError(mensajeError(err, 'perfil'))}
        }).finally(()=>{
          if(activo&&version===versionEvento)setSesionCargada(true)
        })
      }, 0)
    })

    return () => {
      activo = false
      ++cargaPerfil.current
      subscription.unsubscribe()
    }
  }, [cargarPerfil])

  async function handleLogin(email, password, captchaToken) {
    setError('')
    setMensajeLogin('')
    const { user } = await iniciarSesion(email, password, captchaToken)
    setPagina(destinoIngreso.current)
    await cargarPerfil(user)
  }

  async function handleRegister(datos) {
    if (!registroPublico) throw new Error('El registro no está disponible en este momento.')
    setError('')
    const resultado = await registrarCliente(datos)
    if (!resultado.session) return { confirmationRequired: true }
    setPagina(destinoIngreso.current)
    await cargarPerfil(resultado.user)
    setMostrarRegistro(false)
    return resultado
  }

  async function handleLogout() {
    setError('')
    try {
      await cerrarSesionAuth()
    } catch (err) {
      setError(mensajeError(err, 'sesion'))
      return
    }
    ++cargaPerfil.current
    setUsuarioActual(null)
    setMostrarRegistro(false)
    setVistaVisitante('inicio')
    destinoIngreso.current='inicio'
    setPagina('inicio')
    setCarritos({}); setCarritoAbierto(false); setSolicitud(null); setAvisoCompra(''); setErrorCompra('')
  }

  async function passwordCambiada() {
    setMensajeLogin(MENSAJE_PASSWORD_CAMBIADA)
    await cerrarSesionPassword('global')
    ++cargaPerfil.current
    setUsuarioActual(null)
    setMostrarRegistro(false)
    setVistaVisitante('login')
    destinoIngreso.current='inicio'
    setPagina('inicio')
    setCarritos({});setCarritoAbierto(false);setSolicitud(null);setAvisoCompra('');setErrorCompra('');setError('')
  }

  if (!sesionCargada) return <main className="contenido ayy-carga-centrada"><IndicadorCarga texto="Cargando tu sesión…" /></main>

  function navegarVisitante(destino) {
    if(destino==='productos'){
      destinoIngreso.current='productos'
      setPagina('productos')
      setVistaVisitante('login')
    } else {
      destinoIngreso.current='inicio'
      setPagina('inicio')
      setVistaVisitante(destino)
    }
    setMostrarRegistro(false)
    window.scrollTo({top:0,behavior:'auto'})
  }

  if (!usuarioActual) {
    if(registroPublico && mostrarRegistro){
      return <><Registro onRegister={handleRegister} onCancel={()=>{setMostrarRegistro(false);setVistaVisitante('login')}}/>{error&&<p role="alert" className="error">{error}</p>}</>
    }
    if(vistaVisitante==='login'){
      return <><Login mensaje={mensajeLogin} onLogin={handleLogin} onRegister={registroPublico?()=>setMostrarRegistro(true):undefined} onVolver={()=>navegarVisitante('inicio')}/>{error&&<p role="alert" className="error">{error}</p>}</>
    }
    return <>
      <MenuVisitante pagina={vistaVisitante} onNavigate={navegarVisitante} onRegister={registroPublico?()=>{destinoIngreso.current='inicio';setPagina('inicio');setMostrarRegistro(true)}:undefined}/>
      {vistaVisitante==='nosotros'?<SobreNosotros visitante/>:<Dashboard usuario={null} onNavigate={navegarVisitante}/>}
      <PiePublico/>
      {error&&<p role="alert" className="error">{error}</p>}
    </>
  }

 const paginasAdmin = ['usuarios', 'envios', 'gestion-productos', 'gestion-mixes', 'gestion-ofertas', 'precios', 'estadisticas', 'config-envios']

  const paginaSegura =
    (paginasAdmin.includes(pagina) && !usuarioActual.esAdministrador) || (pagina === 'pedidos' && usuarioActual.esAdministrador)
      ? 'inicio'
      : pagina === 'config-envios' ? 'envios' : pagina === 'gestion-mixes' ? 'gestion-productos' : pagina === 'mixes' ? 'productos' : pagina

  const contenido = {
    inicio: <Dashboard usuario={usuarioActual} onNavigate={setPagina} />,
    usuarios: <GestionUsuarios usuario={usuarioActual} />,
    envios: <GestionEnvios key="admin" />,
    pedidos: usuarioActual.esAdministrador ? null : <GestionEnvios key={usuarioActual.id} clienteId={usuarioActual.id} />,
    'gestion-productos': <GestionProductos />,
    productos: <Productos key={usuarioActual.id} onAgregar={usuarioActual.esAdministrador ? undefined : agregarProducto} carrito={carrito} ocupado={comprando} />,
    'gestion-ofertas': <GestionComercial key="ofertas" modo="ofertas" />,
    precios: <GestionComercial key="precios" modo="precios" />,
    estadisticas: <Estadisticas />,
    perfil: <MiPerfil key={usuarioActual.id} usuario={usuarioActual} onGuardar={guardarPerfil} onPasswordChanged={passwordCambiada}/>,
    nosotros: <SobreNosotros />,
  }

  return <>
    <Menu usuario={usuarioActual} pagina={paginaSegura} onNavigate={setPagina} onLogout={handleLogout} cantidadCarrito={carrito.reduce((s,p)=>s+p.cantidad,0)} onCarrito={()=>setCarritoAbierto(true)} />
    {avisoCompra && <p className="carrito-aviso" role="status">{avisoCompra}</p>}
    {!usuarioActual.esAdministrador && carritoAbierto && <Carrito usuario={usuarioActual} onGuardarDomicilio={guardarPerfil} items={carrito} onQuitar={quitarProducto} onCambiarCantidad={cambiarCantidadProducto} onCerrar={()=>setCarritoAbierto(false)} onSeguirComprando={()=>{setCarritoAbierto(false);setPagina('productos')}} onComprar={comprar} ocupado={comprando} error={errorCompra} />}
    {contenido[paginaSegura] ?? contenido.inicio}
    {error && <p className="error">{error}</p>}
  </>
}

export default App
