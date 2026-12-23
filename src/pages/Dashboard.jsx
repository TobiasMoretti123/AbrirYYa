import logo from '../assets/logo-abriryya.png'

function Dashboard({ usuario, onNavigate }) {
  return <main className="landing" id="inicio">
    <section className="hero-abrir">
      <div className="hero-copy">
        <span className="eyebrow">🌿 Vegetales listos para cocinar</span>
        <h1>¡Abrí y <em>cociná!</em></h1>
        <p>En "Abrir Y Ya" hacemos tu cocina más práctica con vegetales cortados y envasados al vacío. Menos tiempo preparando, más tiempo disfrutando.</p>
        <div className="hero-actions"><button className="btn-verde" onClick={() => onNavigate('productos')}>{usuario.esAdministrador ? 'Conocé nuestros productos' : 'Comprar'} <span aria-hidden="true">→</span></button><button className="btn-claro" onClick={() => onNavigate('nosotros')}>Nuestra historia</button></div>
        <p className="hero-saludo">¡Hola, {usuario.nombre}! Qué bueno verte por acá.</p>
      </div>
      <div className="hero-art" aria-label="Identidad de Abrir Y Ya y vegetales frescos">
        <div className="hero-orbita orbita-uno"/><div className="hero-orbita orbita-dos"/>
        <div className="hero-logo"><img src={logo} alt="Logo AbrirYYa" /></div>
        <span className="veggie veggie-uno" aria-hidden="true">🧅</span><span className="veggie veggie-dos" aria-hidden="true">🥕</span><span className="veggie veggie-tres" aria-hidden="true">🥬</span><span className="veggie veggie-cuatro" aria-hidden="true">🎃</span>
        <div className="hero-etiqueta">Hecho para simplificar tu día ♡</div>
      </div>
    </section>
    <section className="beneficios">
      <div className="section-heading"><span className="eyebrow">¿Por qué elegirnos?</span><h2>Tu cocina, más simple</h2><p>Ingredientes prácticos para que dediques tu tiempo a lo que más disfrutás.</p></div>
      <div className="benefit-grid">
        <article className="benefit-card"><span className="benefit-icon">🔪</span><h3>Ya cortados</h3><p>Ahorrá tiempo de preparación con vegetales listos para usar en tus recetas.</p></article>
        <article className="benefit-card"><span className="benefit-icon">📦</span><h3>Envasados al vacío</h3><p>Productos presentados en envases prácticos para organizar tu cocina.</p></article>
        <article className="benefit-card"><span className="benefit-icon">🍲</span><h3>Más tiempo para vos</h3><p>Concentrate en cocinar y disfrutar, sin tantas tareas previas.</p></article>
      </div>
    </section>
    <section className="home-cta"><div><span className="eyebrow">Conocé "Abrir Y Ya"</span><h2>Comer rico puede ser más fácil</h2><p>Descubrí nuestro emprendimiento y seguinos para conocer las novedades.</p></div><a className="btn-verde" href="https://www.instagram.com/abrir.yya/" target="_blank" rel="noopener noreferrer">Visitar Instagram ↗</a></section>
  </main>
}
export default Dashboard
