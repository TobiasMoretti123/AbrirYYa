import logo from '../assets/logo-abriryya.png'

function Dashboard({ usuario, onNavigate }) {
  return <main className="landing" id="inicio">
    <section className="hero-abrir">
      <div className="hero-copy">
        <span className="eyebrow">🌿 Vegetales listos para cocinar</span>
        <h1>¡Abrí y <em>cociná!</em></h1>
        <p>Vegetales frescos, limpios y listos para cocinar. Nosotras nos ocupamos de lavar, pelar y cortar. Vos solo abrís el paquete y ¡a&nbsp;cocinar!.</p>
        <div className="hero-actions"><button className="btn-verde" onClick={() => onNavigate('productos')}>{usuario.esAdministrador ? 'Conocé nuestros productos' : 'Comprar'} <span aria-hidden="true">→</span></button><button className="btn-claro" onClick={() => onNavigate('nosotros')}>Nuestra historia</button></div>
        <p className="hero-saludo">¡Hola, {usuario.nombre}! ¿Qué cocinamos hoy?</p>
      </div>
      <div className="hero-art" aria-label="Identidad de Abrir Y Ya y vegetales frescos">
        <div className="hero-orbita orbita-uno"/><div className="hero-orbita orbita-dos"/>
        <div className="hero-logo"><img src={logo} alt="Logo AbrirYYa" /></div>
        <span className="veggie veggie-uno" aria-hidden="true">🧅</span><span className="veggie veggie-dos" aria-hidden="true">🥕</span><span className="veggie veggie-tres" aria-hidden="true">🥬</span><span className="veggie veggie-cuatro" aria-hidden="true">🎃</span>
        <div className="hero-etiqueta">Menos preparación, más sabor ♡</div>
      </div>
    </section>
    <section className="beneficios">
      <div className="section-heading"><span className="eyebrow">Beneficios</span><h2>¡Que cocinar sea un placer!</h2><p>Comer rico y saludable todos los días puede ser mucho más fácil.</p></div>
      <div className="benefit-grid">
        <article className="benefit-card"><span className="benefit-icon">🥗</span><h3>Alimentación saludable</h3><p>Sumá más vegetales a tus comidas de todos los días, sin complicarte.</p></article>
        <article className="benefit-card"><span className="benefit-icon">🔪</span><h3>Listos para usar</h3><p>Olvidate de lavar, pelar y picar. Ahorrá tiempo y ayudá a reducir el desperdicio.</p></article>
        <article className="benefit-card"><span className="benefit-icon">📦</span><h3>Planificá tus comidas</h3><p>Con nuestros vegetales envasados al vacío, organizar tus recetas de la semana es más práctico.</p></article>
      </div>
    </section>
    <section className="home-cta"><div><span className="eyebrow">Conocé Abrir Y Ya</span><h2>Comer saludable puede ser más fácil</h2><p>Descubrinos y seguinos en Instagram para conocer nuestros productos y novedades. ¡Nos encanta acompañarte en tu cocina!</p></div><a className="btn-verde" href="https://www.instagram.com/abrir.yya/" target="_blank" rel="noopener noreferrer">Visitar Instagram ↗</a></section>
  </main>
}
export default Dashboard
