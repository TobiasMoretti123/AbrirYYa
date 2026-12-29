import logo from '../assets/logo-abriryya.png'
import ImagenConCarga from '../components/ImagenConCarga'
import duenas from '../assets/monica-y-karina.webp'
import CarruselProductos from '../components/CarruselProductos'
import '../styles/sobre-carrusel.css'

function SobreNosotros({visitante=false}={}) {
  return <main className="landing about-page">
    <section className="about-hero about-hero-duenas">
      <div>
        <span className="eyebrow">Quiénes somos 🌱</span>
        <h1>¡<em>Conocenos</em>!</h1>
        <p>Detrás de Abrir Y Ya estamos nosotras, Mónica y Karina. Este proyecto nació de algo que nos pasa a muchas personas: querer comer fresco y casero todos los días, sin pasar horas preparando la comida.</p>
        <p>¡Qué lindo tenerte por acá!</p>
      </div>
      <figure className="about-duenas">
        <ImagenConCarga variante="retrato" src={duenas} alt="Mónica y Karina, las creadoras de Abrir Y Ya, con sus delantales de cocina" width="1200" height="1600" />
        <figcaption><strong>Mónica y Karina</strong><span>Las manos detrás de Abrir Y Ya ♡</span></figcaption>
      </figure>
    </section>
    <section className="about-story">
      {visitante ? <div className="publico-portada-logo publico-logo-historia"><img src={logo} alt="Abrir Y Ya"/></div> : <CarruselProductos soloImagenes />}
      <div>
        <span className="eyebrow">Nuestro proyecto</span>
        <h2>Menos tiempo preparando, más tiempo disfrutando</h2>
        <p>Estamos convencidas de que comer casero, rico y saludable no tendría que llevarte horas en la cocina.</p>
        <p>Seleccionamos, lavamos, cortamos y envasamos al vacío vegetales frescos y naturales, listos para cocinar. Nosotras hacemos la preparación y vos ponés tu toque.</p>
        <p>¡Abrí, cociná y disfrutá!</p>
      </div>
    </section>
    <section className="about-values">
      <h2>Lo que nos inspira</h2>
      <div className="benefit-grid">
        <article className="benefit-card"><span className="benefit-icon">🌿</span><h3>La frescura de lo natural</h3><p>Elegimos vegetales frescos para que disfrutes su sabor y textura en tus recetas de siempre.</p></article>
        <article className="benefit-card"><span className="benefit-icon">⏱️</span><h3>El valor de tu tiempo</h3><p>Hacemos el trabajo previo por vos, así disfrutás más de cocinar y pasás menos tiempo limpiando.</p></article>
        <article className="benefit-card"><span className="benefit-icon">💚</span><h3>Tu cocina sin vueltas</h3><p>Vegetales y mezclas listas para resolver las comidas de la semana con ideas ricas, simples y saludables.</p></article>
      </div>
    </section>
  </main>
}
export default SobreNosotros
