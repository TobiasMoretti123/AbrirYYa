import { useState, useEffect, useRef } from 'react'
import logo from '../assets/logo-abriryya.png'
import IndicadorCarga from './IndicadorCarga'

function Menu({ usuario, pagina, onNavigate, onLogout, cantidadCarrito, onCarrito }) {
  const [abierto, setAbierto] = useState(false)
  const [cerrando, setCerrando] = useState(false)
  const cierreEnCurso = useRef(false)
  async function salir() {
    if (cierreEnCurso.current) return
    cierreEnCurso.current=true; setCerrando(true)
    try { await onLogout() } finally { cierreEnCurso.current=false; setCerrando(false) }
  }
  const nav = useRef(null)
  useEffect(() => setAbierto(false), [pagina])
  const enlacesAdmin = [
    { id: 'usuarios', texto: 'Gestionar usuarios' },
    { id: 'envios', texto: 'Gestión de envíos' },
    { id: 'gestion-productos', texto: 'Gestionar productos' },
    { id: 'gestion-ofertas', texto: 'Gestionar ofertas' },
    { id: 'precios', texto: 'Actualizar precios' },
    { id: 'estadisticas', texto: 'Estadísticas' },
  ]
  const enlacesTienda = [
    { id: 'productos', texto: usuario.esAdministrador ? 'Productos' : 'Comprar' },
    ...(!usuario.esAdministrador ? [{id:'pedidos',texto:'Mis pedidos'}] : []),
    { id: 'nosotros', texto: 'Sobre nosotras' },
  ]
  function irAlInicio() {
    setAbierto(false)
    nav.current?.querySelectorAll('details[open]').forEach(d=>{d.open=false})
    onNavigate('inicio')
    window.scrollTo({top:0,behavior:'auto'})
  }

  return (
    <header className="navbar">
      <button
        type="button"
        className="brand"
        onClick={irAlInicio}
        aria-label="Ir al inicio"
        title="Ir al inicio"
        aria-current={pagina==='inicio'?'page':undefined}
      >
        <img src={logo} alt="" />
        <span>
          <strong>Abrir Y Ya</strong>
          <small>Vegetales listos para cocinar</small>
        </span>
      </button>

      <button type="button" className="nav-movil" aria-expanded={abierto} onClick={()=>setAbierto(!abierto)}>☰ Menú</button>
      <nav ref={nav} className={`nav-links ${abierto?'nav-abierto':''}`} aria-label="Menú principal">
        {usuario.esAdministrador ? <>
          {[['Administración',enlacesAdmin],['Tienda',enlacesTienda]].map(([titulo,items])=><details className="nav-grupo" key={titulo}><summary className={`nav-enlace ${items.some(e=>e.id===pagina)?'activo':''}`}>{titulo} ▾</summary><div className="nav-desplegable">{items.map(e=><button key={e.id} className={`nav-enlace ${pagina===e.id?'activo':''}`} onClick={ev=>{ev.currentTarget.closest('details').open=false;setAbierto(false);onNavigate(e.id)}}>{e.texto}</button>)}</div></details>)}
        </> : enlacesTienda.map(e=><button key={e.id} className={`nav-enlace ${pagina===e.id?'activo':''}`} onClick={()=>{setAbierto(false);onNavigate(e.id)}}>{e.texto}</button>)}
      </nav>

      <div className="nav-cuenta">
        {!usuario.esAdministrador && <button type="button" className={`boton-carrito ${cantidadCarrito ? 'carrito-lleno' : ''}`} onClick={onCarrito} aria-label={`Abrir carrito, ${cantidadCarrito} unidades`}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 3h3l3 12h11l3-9H6" fill={cantidadCarrito?'currentColor':'none'}/><circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/></svg>
          {cantidadCarrito>0 && <span>{cantidadCarrito}</span>}
        </button>}
        <div className="usuario-conectado">
          <button type="button" className="nav-perfil" aria-current={pagina==='perfil'?'page':undefined}
            aria-label={`Abrir perfil de ${usuario.nombre} ${usuario.apellido}`}
            title="Mi perfil"
            onClick={()=>{setAbierto(false);onNavigate('perfil')}}>
            <strong>{usuario.nombre} {usuario.apellido}</strong>
            <small className="nav-domicilio">{usuario.esAdministrador?'Administrador':usuario.direccion||'Agregar domicilio'}</small>
          </button>
        </div>

        <button
          type="button"
          className="boton-salir"
          onClick={salir} disabled={cerrando}
        >
          {cerrando ? <IndicadorCarga compacto texto="Cerrando sesión…" /> : "Cerrar sesión"}
        </button>
      </div>
    </header>
  )
}

export default Menu