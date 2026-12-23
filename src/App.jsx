import { mensajeError } from './utils/mensajesError'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './services/supabase'
import { obtenerPerfil, registrarCliente, iniciarSesion, cerrarSesion as cerrarSesionAuth } from './services/usuarioService'
import { crearUsuarioDesdePerfil } from './models/Usuario'
import Login from './components/Login'
import Registro from './components/Registro'
import Menu from './components/Menu'
import Dashboard from './pages/Dashboard'
import GestionUsuarios from './pages/GestionUsuarios'
import Productos from './pages/Productos'
import SobreNosotros from './pages/SobreNosotros'
import GestionEnvios from './pages/GestionEnvios'
import GestionProductos from './pages/GestionProductos'
import Estadisticas from './pages/Estadisticas'
import './App.css'
import GestionComercial from './pages/GestionComercial'
import MiPerfil from './pages/MiPerfil'
import { actualizarPerfil } from './services/usuarioService'
import Carrito from './components/Carrito'
import { crearPedido } from './services/pedidoService'
import { agregarLineaCarrito, modificarCantidadCarrito, cantidadRestanteCarrito } from './utils/tienda'

const betaPrivada = import.meta.env.VITE_REGISTRO_PUBLICO !== 'true'

function App() {
  const [usuarioActual, setUsuarioActual] = useState(null)
  const [sesionCargada, setSesionCargada] = useState(false)
  const [mostrarRegistro, setMostrarRegistro] = useState(false)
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
    if (nuevo === carrito) {
      setAvisoCompra(cantidadRestanteCarrito(carrito,v?.p?.id)===0?'Alcanzaste el límite de esta presentación o del carrito. Podés editarlo desde el carrito.':'No se pudo agregar esa cantidad. Revisá las unidades disponibles para agregar.')
      return false
    }
    cambiarCarrito(a => agregarLineaCarrito(a,v,cantidad))
    const acumuladas=nuevo.find(p=>p.id===v.p.id).cantidad
    setAvisoCompra(`${v.v.nombre}: agregaste ${cantidad} ${Number(cantidad)===1?'unidad':'unidades'}. ${acumuladas} de esta presentación en el carrito.`)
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
      console.error("Error al confirmar pedido", {code:err.code,message:err.message,details:err.details,hint:err.hint})
      setErrorCompra(err.message==='Precio actualizado'||err.message==='Producto no disponible'?'Un producto cambió de precio o disponibilidad. Quitalo del carrito y volvé a seleccionarlo desde el catálogo actualizado.':err.code==='PGRST202'?'El sistema de pedidos todavía no está disponible. Avisale al administrador.':['Cotización vencida o inválida','Cotización modificada','Configuración de envío modificada','Fuera de cobertura'].includes(err.message)?'La cotización ya no es válida. Volvé a calcular la entrega.':err.message==='Datos de entrega incompletos'?'Faltan datos de entrega en tu cuenta. Contactá al administrador.':'No pudimos confirmar el pedido. Intentá nuevamente sin modificar el carrito.')
    } finally {setComprando(false)}
  }

  async function guardarPerfil(datos) {
    const perfil=await actualizarPerfil({...usuarioActual,...datos})
    setUsuarioActual(crearUsuarioDesdePerfil(perfil))
  }

  const cargarPerfil = useCallback(async (user) => {
    if (!user) {
      setUsuarioActual(null)
      return
    }
    const perfil = await obtenerPerfil(user.id)
    setUsuarioActual(crearUsuarioDesdePerfil(perfil))
  }, [])

  useEffect(() => {
    let activo = true
    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!activo) return
      if (sessionError) setError(mensajeError(sessionError, 'sesion'))
      try {
        await cargarPerfil(data.session?.user ?? null)
      } catch (err) {
        setError(mensajeError(err, 'perfil'))
        setUsuarioActual(null)
      } finally {
        if (activo) setSesionCargada(true)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Diferimos la consulta para evitar ejecutar operaciones de red dentro del callback de Auth.
      setTimeout(() => {
        if (activo) cargarPerfil(session?.user ?? null).catch(err => setError(mensajeError(err, 'perfil')))
      }, 0)
    })

    return () => {
      activo = false
      subscription.unsubscribe()
    }
  }, [cargarPerfil])

  async function handleLogin(email, password) {
    setError('')
    const { user } = await iniciarSesion(email, password)
    await cargarPerfil(user)
  }

  async function handleRegister(datos) {
    if (betaPrivada) throw new Error('Registro por invitación durante la beta.')
    setError('')
    const resultado = await registrarCliente(datos)
    setMostrarRegistro(false)
    if (!resultado.session) {
      setMostrarRegistro(true)
      return { confirmationRequired: true }
    }
    await cargarPerfil(resultado.user)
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
    setUsuarioActual(null)
    setMostrarRegistro(false)
    setPagina('inicio')
    setCarritos({}); setCarritoAbierto(false); setSolicitud(null); setAvisoCompra(''); setErrorCompra('')
  }

  if (!sesionCargada) return <main className="contenido"><p>Cargando sesión...</p></main>

  if (!betaPrivada && mostrarRegistro && !usuarioActual) {
    return <><Registro onRegister={handleRegister} onCancel={() => setMostrarRegistro(false)} />{error && <p className="error">{error}</p>}</>
  }

  if (!usuarioActual) {
    return <><Login onLogin={handleLogin} onRegister={betaPrivada ? undefined : () => setMostrarRegistro(true)} />{error && <p className="error">{error}</p>}</>
  }

 const paginasAdmin = ['usuarios', 'envios', 'gestion-productos', 'gestion-mixes', 'gestion-ofertas', 'precios', 'estadisticas', 'config-envios']

  const paginaSegura =
    paginasAdmin.includes(pagina) && !usuarioActual.esAdministrador
      ? 'inicio'
      : pagina === 'config-envios' ? 'envios' : pagina === 'gestion-mixes' ? 'gestion-productos' : pagina === 'mixes' ? 'productos' : pagina

  const contenido = {
    inicio: <Dashboard usuario={usuarioActual} onNavigate={setPagina} />,
    usuarios: <GestionUsuarios usuario={usuarioActual} />,
    envios: <GestionEnvios key="admin" />,
    pedidos: usuarioActual.esAdministrador ? null : <GestionEnvios key={usuarioActual.id} clienteId={usuarioActual.id} />,
    'gestion-productos': <GestionProductos />,
    productos: <Productos key={usuarioActual.id} onAgregar={usuarioActual.esAdministrador ? undefined : agregarProducto} carrito={carrito} onCarrito={usuarioActual.esAdministrador ? undefined : ()=>setCarritoAbierto(true)} ocupado={comprando} />,
    'gestion-ofertas': <GestionComercial key="ofertas" modo="ofertas" />,
    precios: <GestionComercial key="precios" modo="precios" />,
    estadisticas: <Estadisticas />,
    perfil: !usuarioActual.esAdministrador ? <MiPerfil key={usuarioActual.id} usuario={usuarioActual} onGuardar={guardarPerfil}/> : null,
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
