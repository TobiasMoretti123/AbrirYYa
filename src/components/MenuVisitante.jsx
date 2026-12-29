import logo from '../assets/logo-abriryya.png'

export default function MenuVisitante({pagina,onNavigate,onRegister}) {
  return <header className="navbar navbar-publica">
    <button type="button" className="brand" onClick={()=>onNavigate('inicio')} aria-label="Ir al inicio">
      <img src={logo} alt=""/><span><strong>Abrir Y Ya</strong><small>Vegetales listos para cocinar</small></span>
    </button>
    <nav className="publico-enlaces" aria-label="Menú principal">
      <button type="button" className={'nav-enlace '+(pagina==='nosotros'?'activo':'')} onClick={()=>onNavigate('nosotros')}>Sobre nosotras</button>
      <button type="button" className="nav-enlace" onClick={()=>onNavigate('productos')}>Comprar</button>
    </nav>
    <div className="publico-cuenta">
      <button type="button" className="boton-salir" onClick={()=>onNavigate('login')}>Iniciar sesión</button>
      {onRegister && <button type="button" className="btn-verde" onClick={onRegister}>Crear cuenta</button>}
    </div>
  </header>
}
