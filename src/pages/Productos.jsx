
import { useEffect, useState } from 'react'
import {
  cargarCatalogo,
  imagenUrl,
  moneda, precioVigente
} from '../services/productoService'
import { mensajeError } from '../utils/mensajesError'

function ProductoCard({ vegetal, variantes, onAgregar }) {
  const [corteId, setCorteId] = useState(vegetal.categoria==='mix'?variantes[0].c.id:'')
  const [peso, setPeso] = useState('')

  const cortes = [
    ...new Map(
      variantes.map(v => [v.c.id, v.c])
    ).values()
  ].sort((a, b) => a.corte.localeCompare(b.corte, 'es'))

  const pesos = [
    ...new Set(
      variantes
        .filter(v => v.c.id === corteId)
        .map(v => v.r.peso)
    )
  ].sort((a, b) => a - b)

  const corteSeleccionado = cortes.find(
    c => c.id === corteId
  )

  const productoSeleccionado = variantes.find(
    v => v.c.id === corteId &&
         v.r.peso === Number(peso)
  )

  const enOferta = variantes.some(v => v.r.base > v.r.precio)
  const descuento = productoSeleccionado?.r.descuento || 0
  const imagen = corteSeleccionado
    ? corteSeleccionado.imagen
    : cortes.find(c => c.imagen)?.imagen

  function cambiarCorte(e) {
    setCorteId(e.target.value)
    setPeso('')
  }

  return (
    <article className={`catalogo-card${vegetal.categoria === 'mix' ? ' catalogo-card-mix' : ''}`}>

      <div className="catalogo-imagen-promo">
      {enOferta && <span className="oferta-etiqueta">En oferta</span>}
      {imagen ? (
        <img
          src={imagenUrl(imagen)}
          alt={`${vegetal.nombre} ${
            corteSeleccionado?.corte || ''
          }`}
          loading="lazy"
        />
      ) : (
        <div className="catalogo-sin-imagen">
          Imagen próximamente
        </div>
      )}

      </div>
      <h2>{vegetal.nombre}</h2>

      {vegetal.categoria==='mix' ? <p className="catalogo-ingredientes">{vegetal.ingredientes}</p> : <label>
        Tipo de corte

        <select
          value={corteId}
          onChange={cambiarCorte}
        >
          <option value="">Seleccioná un corte</option>

          {cortes.map(corte => (
            <option
              key={corte.id}
              value={corte.id}
            >
              {corte.corte}
            </option>
          ))}
        </select>
      </label>}

      <label>
        Peso

        <select
          value={peso}
          onChange={e => setPeso(e.target.value)}
          disabled={!corteId}
        >
          <option value="">Seleccioná un peso</option>

          {pesos.map(p => (
            <option key={p} value={p}>
              {p === 1000 ? '1 kg' : `${p} g`}{variantes.some(v => v.c.id === corteId && v.r.peso === p && v.r.base > v.r.precio) ? ' · En oferta' : ''}
            </option>
          ))}
        </select>
      </label>

      <div
        className="catalogo-precio"
        aria-live="polite"
      >
        {productoSeleccionado ? (
          <div className="oferta-precios">
            {descuento > 0 && <div className="oferta-anterior"><del>{moneda(productoSeleccionado.r.base)}</del><span className="oferta-porcentaje">−{descuento}%</span></div>}
            <strong>{moneda(productoSeleccionado.r.precio)}</strong>
            {descuento > 0 && <small className="oferta-ahorro">Ahorrás {moneda(productoSeleccionado.r.base - productoSeleccionado.r.precio)}</small>}
          </div>
        ) : (
          <small>
            {vegetal.categoria === 'mix' ? 'Seleccioná el peso para ver el precio.' : 'Seleccioná el corte y el peso para ver el precio.'}
          </small>
        )}
      </div>

      {onAgregar && <button type="button" disabled={!productoSeleccionado} onClick={()=>{ if(onAgregar(productoSeleccionado)!==false){setCorteId(vegetal.categoria==='mix'?variantes[0].c.id:'');setPeso('')} }}>Agregar al carrito</button>}
    </article>
  )
}

export default function Productos({ onAgregar, modo="vegetal" }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState('')

  useEffect(() => {
    cargarCatalogo()
      .then(setData)
      .catch(err =>
        setError(mensajeError(err, 'productos'))
      )
  }, [])

  const items = (data?.productos || [])
    .filter(p => p.activo)
    .map(p => ({
      p,
      v: data.vegetales.find(
        v => v.id === p.vegetal_id
      ),
      c: data.cortes.find(
        c => c.id === p.corte_id
      ),
      r: data.precios.find(
        r => r.id === p.precio_id
      )
    }))
    .filter(x => x.v?.activo && x.c && x.r)
    .filter(x => x.v.categoria===modo)
    .map(x=>({...x,r:{...x.r,base:Number(x.r.precio),descuento:Number(data.ofertas.find(o=>o.activo&&o.producto_id===x.p.id)?.descuento || 0),precio:precioVigente(data,x.p,x.r)}}))

  const vegetales = (data?.vegetales || [])
    .filter(v =>
      v.activo &&
      items.some(item => item.v.id === v.id)
    )

  const vegetalesFiltrados = vegetales.filter(
    v => !filtro || v.id === filtro
  )

  return (
    <main className="contenido gestion-catalogo">

      <h1>{modo==="mix"?"Mixes":"Productos"}</h1>
      <p>Vegetales listos para cocinar.</p>

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : !data ? (
        <p>Cargando catálogo...</p>
      ) : (
        <>
          <label>
            Vegetal

            <select
              value={filtro}
              onChange={e => setFiltro(e.target.value)}
            >
              <option value="">Todos</option>

              {vegetales.map(v => (
                <option key={v.id} value={v.id}>
                  {v.nombre}
                </option>
              ))}
            </select>
          </label>

          <div className="catalogo-grid">

            {vegetalesFiltrados.map(vegetal => (
              <ProductoCard
                key={vegetal.id}
                vegetal={vegetal}
                onAgregar={onAgregar}
                variantes={items.filter(
                  item => item.v.id === vegetal.id
                )}
              />
            ))}

          </div>

          {!vegetalesFiltrados.length && (
            <p>
              No hay productos disponibles para esta selección.
            </p>
          )}
        </>
      )}

    </main>
  )
}
