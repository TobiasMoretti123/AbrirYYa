import VistaImagen from './VistaImagen'

// Una sola vista previa por vez: seleccionar otra presentación no pierde los archivos elegidos.
export default function ImagenModal({ archivo, ruta, alt, onFile, onRemove }) {
  return <div className="modal-imagen">
    <div className="modal-imagen-preview"><VistaImagen archivo={archivo} ruta={ruta} alt={alt} /></div>
    <label className="modal-file">
      <span>{archivo || ruta ? 'Cambiar imagen' : 'Seleccionar imagen'}</span>
      <input type="file" aria-label={alt ? `Cargar imagen de ${alt}` : 'Cargar imagen'} accept="image/jpeg,image/png,image/webp"
        onChange={event => { const seleccion = event.target.files?.[0]; if (seleccion) onFile(seleccion); event.target.value = '' }} />
    </label>
    {archivo && <small className="modal-nombre-archivo" title={archivo.name}>{archivo.name}</small>}
    {(archivo || ruta) && <button type="button" className="modal-btn-quitar" onClick={onRemove}>Quitar imagen</button>}
    <small>JPG, PNG o WebP · hasta 5 MB</small>
  </div>
}
