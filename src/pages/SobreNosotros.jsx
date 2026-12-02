import logo from '../assets/logo-abriryya.png'

function SobreNosotros() {
  return <main className="landing about-page">
    <section className="about-hero"><div><span className="eyebrow">Nuestra esencia 🌱</span><h1>Conocé <em>Abrir Y Ya</em></h1><p>Un emprendimiento pensado para hacer más simple la preparación de tus comidas de todos los días.</p></div><img src={logo} alt="Logo del emprendimiento AbrirYYa" /></section>
    <section className="about-story"><div className="about-symbol" aria-hidden="true">🧅 🥕 🥬</div><div><span className="eyebrow">Lo que hacemos</span><h2>Practicidad en cada envase</h2><p>En "Abrir Y Ya" nos dedicamos a la venta de productos alimenticios, especialmente vegetales cortados y envasados al vacío.</p><p>Ofrecemos opciones como cebolla ya cortada y zapallo, para que puedas incorporarlos a tus preparaciones sin dedicar tanto tiempo a pelar y cortar.</p><p>Nuestra propuesta es sencilla: ayudarte a disfrutar de la cocina con ingredientes prácticos y fáciles de usar.</p></div></section>
    <section className="about-values"><h2>Lo que nos inspira</h2><div className="benefit-grid"><article className="benefit-card"><span className="benefit-icon">🌿</span><h3>Ingredientes</h3><p>Vegetales que podés incorporar a tus comidas cotidianas.</p></article><article className="benefit-card"><span className="benefit-icon">⏱️</span><h3>Ahorro de tiempo</h3><p>Menos pasos previos para empezar a cocinar.</p></article><article className="benefit-card"><span className="benefit-icon">💚</span><h3>Cercanía</h3><p>Un emprendimiento que busca acompañarte en tu cocina.</p></article></div></section>
    <section className="home-cta"><div><span className="eyebrow">Seguinos</span><h2>Encontranos en Instagram</h2><p>Conocé más sobre "Abrir Y Ya", nuestros productos y novedades en @abrir.yya.</p></div><a className="btn-verde" href="https://www.instagram.com/abrir.yya/" target="_blank" rel="noopener noreferrer">Ir a @abrir.yya ↗</a></section>
  </main>
}
export default SobreNosotros
