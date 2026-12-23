import { formatearTelefono } from '../utils/validaciones'
import { VENDEDORES } from '../config/contactos'

export default function ContactosVendedores(){
 const contactos=VENDEDORES.filter(v=>typeof v.nombre==='string'&&v.nombre.trim()&&typeof v.whatsapp==='string'&&/^\d{8,15}$/.test(v.whatsapp))
 return <section className="contacto-vendedores">
  <h3>Coordinar con el vendedor</h3>
  <p>El pedido quedará registrado y podrán acordar el lugar, horario y costo de entrega, si corresponde.</p>
  {contactos.length?<div className="contacto-vendedores-lista">{contactos.map((v,i)=><a key={i} href={`https://wa.me/${v.whatsapp}`} target="_blank" rel="noopener noreferrer"><strong>{v.nombre}</strong><span>{formatearTelefono('+'+v.whatsapp)} · WhatsApp ↗</span></a>)}</div>:<p className="contacto-vendedores-pendiente">Los números de contacto estarán disponibles próximamente.</p>}
 </section>
}
