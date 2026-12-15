import { useState, useEffect } from 'react'
import logo from '../assets/logo-abriryya.png'

function Menu({ usuario, pagina, onNavigate, onLogout, cantidadCarrito, onCarrito }) {
  const [abierto, setAbierto] = useState(false)
  useEffect(() => setAbierto(false), [pagina])
  const enlaces = [
    { id: 'inicio', texto: 'Inicio' },
    ...(usuario.esAdministrador
      ? [
          { id: 'usuarios', texto: 'Gestionar usuarios' },
          { id: 'envios', texto: 'Gestión de envíos' },
          { id: 'gestion-productos', texto: 'Gestionar productos' },
          { id: 'gestion-mixes', texto: 'Gestionar mixes' },
          { id: 'gestion-ofertas', texto: 'Gestionar ofertas' },
          { id: 'precios', texto: 'Actualizar precios' },
          { id: 'config-envios', texto: 'Configuración de envíos' },
          { id: 'estadisticas', texto: 'Estadísticas' },
        ]
      : []),
    { id: 'productos', texto: 'Productos' },
    { id: 'mixes', texto: 'Mixes' },
    ...(!usuario.esAdministrador ? [{id:'pedidos',texto:'Mis pedidos'},{id:'perfil',texto:'Mi perfil'}] : []),
    { id: 'nosotros', texto: 'Sobre nosotros' },
  ]

  return (
    <header className="navbar">
      <button
        type="button"
        className="brand"
        onClick={() => onNavigate('inicio')}
        aria-label="Ir al inicio"
      >
        <img src={logo} alt="" />
        <span>
          <strong>Abrir Y Ya</strong>
          <small>Vegetales listos para cocinar</small>
        </span>
      </button>

      <button type="button" className="nav-movil" aria-expanded={abierto} onClick={()=>setAbierto(!abierto)}>☰ Menú</button>
      <nav className={`nav-links ${abierto?'nav-abierto':''}`} aria-label="Menú principal">
        {usuario.esAdministrador ? <>
          <button className="nav-enlace" onClick={()=>onNavigate('inicio')}>Inicio</button>
          {[['Administración',enlaces.slice(1,9)],['Tienda',enlaces.slice(9)]].map(([titulo,items])=><details className="nav-grupo" key={titulo}><summary className={`nav-enlace ${items.some(e=>e.id===pagina)?'activo':''}`}>{titulo} ▾</summary><div className="nav-desplegable">{items.map(e=><button key={e.id} className={`nav-enlace ${pagina===e.id?'activo':''}`} onClick={ev=>{ev.currentTarget.closest('details').open=false;setAbierto(false);onNavigate(e.id)}}>{e.texto}</button>)}</div></details>)}
        </> : enlaces.map(e=><button key={e.id} className={`nav-enlace ${pagina===e.id?'activo':''}`} onClick={()=>{setAbierto(false);onNavigate(e.id)}}>{e.texto}</button>)}
      </nav>

      <div className="nav-cuenta">
        {!usuario.esAdministrador && <button type="button" className={`boton-carrito ${cantidadCarrito ? 'carrito-lleno' : ''}`} onClick={onCarrito} aria-label={`Abrir carrito, ${cantidadCarrito} unidades`}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 3h3l3 12h11l3-9H6" fill={cantidadCarrito?'currentColor':'none'}/><circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/></svg>
          {cantidadCarrito>0 && <span>{cantidadCarrito}</span>}
        </button>}
        <div className="usuario-conectado">
          <strong>{usuario.nombre} {usuario.apellido}</strong>
          <small>
            {usuario.esAdministrador ? 'Administrador' : 'Cliente'}
          </small>
        </div>

        <button
          type="button"
          className="boton-salir"
          onClick={onLogout}
        >
          Cerrar sesión
        </button>
      </div>
    </header>
  )
}

export default Menu