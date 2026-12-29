import logo from '../assets/logo-abriryya.png'
import CarruselProductos from '../components/CarruselProductos'
import dino from '../assets/dino-vegetariano.webp'
import '../styles/inicio-redes.css'
import '../styles/portada-carrusel.css'
import '../styles/mascota.css'

function Dashboard({ usuario, onNavigate }) {
  return <main className="landing" id="inicio">
    <section className="hero-abrir">
      <div className="hero-copy">
        <span className="eyebrow">🌿 Vegetales listos para cocinar</span>
        <h1>¡Abrí y <em>cociná!</em></h1>
        <p>Vegetales frescos, limpios y listos para cocinar. Nosotras nos ocupamos de lavar, pelar y cortar. Vos solo abrís el paquete y ¡a&nbsp;cocinar! Así de fácil.</p>
        <div className="hero-actions"><button className="btn-verde" onClick={() => onNavigate('productos')}>{usuario?.esAdministrador ? 'Conocé nuestros productos' : 'Comprar'} <span aria-hidden="true">→</span></button><button className="btn-claro" onClick={() => onNavigate('nosotros')}>Nuestra historia</button></div>
        {usuario ? <p className="hero-saludo">¡Hola, {usuario.nombre}! ¿Qué cocinamos hoy?</p> : <p className="hero-saludo">Iniciá sesión o creá tu cuenta para ver el catálogo y hacer tu pedido.</p>}
        <a className="hero-instagram" href="https://www.instagram.com/abrir.yya/" target="_blank" rel="noopener noreferrer"
          aria-label="Seguinos en Instagram, @abrir.yya (se abre en otra pestaña)">
          <span className="hero-instagram-icono" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.7" r=".9" fill="currentColor" stroke="none"/></svg>
          </span>
          <span className="hero-instagram-texto"><strong>Seguinos en Instagram</strong><span>@abrir.yya · Productos y novedades</span></span>
          <span className="hero-instagram-flecha" aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="portada-carrusel-bloque">
        {usuario ? <CarruselProductos /> : <div className="publico-portada-logo"><img src={logo} alt="Logo de Abrir Y Ya"/></div>}
      </div>
    </section>
    <section className="beneficios">
      <div className="beneficios-presentacion">
        <div className="section-heading"><span className="eyebrow">Beneficios</span><h2>¡Que cocinar sea un placer!</h2><p>Comer rico y saludable todos los días puede ser mucho más fácil.</p></div>
        <img className="beneficios-mascota" src={dino} alt="Un dinosaurio sonriente dice: Gracias a Abrir y Ya, ahora soy vegetariano." width="660" height="722" loading="lazy" decoding="async" />
      </div>
      <div className="benefit-grid">
        <article className="benefit-card"><span className="benefit-icon">🥗</span><h3>Alimentación saludable</h3><p>Sumá más vegetales a tus comidas de todos los días, sin complicarte.</p></article>
        <article className="benefit-card"><span className="benefit-icon">🔪</span><h3>Listos para usar</h3><p>Olvidate de lavar, pelar y picar. Ahorrá tiempo y ayudá a reducir el desperdicio.</p></article>
        <article className="benefit-card"><span className="benefit-icon">📦</span><h3>Planificá tus comidas</h3><p>Con nuestros vegetales envasados al vacío, organizar tus recetas de la semana es más práctico.</p></article>
      </div>
    </section>
  </main>
}
export default Dashboard
