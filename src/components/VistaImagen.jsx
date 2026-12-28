import ImagenConCarga from './ImagenConCarga'
import { useEffect, useState } from 'react'
import { imagenUrl } from '../services/productoService'
export default function VistaImagen({ archivo, ruta, alt = 'Imagen del producto' }) {
  const [preview, setPreview] = useState(null)
  useEffect(() => {
    if (!archivo) { setPreview(null); return }
    const url = URL.createObjectURL(archivo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [archivo])
  const src = archivo ? preview : imagenUrl(ruta)
  return src ? <ImagenConCarga variante="vista-previa" src={src} alt={alt} /> : <div className="producto-imagen-vacia">Sin imagen</div>
}
