export default function GraficoRanking({ titulo, descripcion, datos, formato, color }) {
  const maximo = Math.max(1, ...datos.map(d => Number(d.valor)))
  return <section className="estadistica-card">
    <h2>{titulo}</h2><p>{descripcion}</p>
    {!datos.length ? <p className="estadistica-vacio">Todavía no hay pedidos entregados para mostrar.</p> : <ol className="estadistica-ranking">
      {datos.map((d, i) => <li key={d.id ?? d.nombre}>
        <div className="estadistica-etiqueta"><span>{i+1}. {d.nombre}</span><strong>{formato(Number(d.valor))}</strong></div>
        <div className="estadistica-pista" aria-hidden="true"><div style={{width: `${Number(d.valor)/maximo*100}%`, backgroundColor: color}} /></div>
        {d.pedidos != null && <small>{d.pedidos} pedido(s) entregado(s)</small>}
      </li>)}
    </ol>}
  </section>
}
