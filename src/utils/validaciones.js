export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const emailValido = email => typeof email === 'string' && email.length <= 254 && EMAIL_REGEX.test(email.trim())
export const requisitosPassword = password => [
  ['Mínimo 8 caracteres', password.length >= 8],
  ['Una letra mayúscula', /[A-Z]/.test(password)],
  ['Una letra minúscula', /[a-z]/.test(password)],
  ['Un número', /[0-9]/.test(password)],
  ['Un símbolo especial', /[^A-Za-z0-9]/.test(password)],
]
export const passwordValida = password => requisitosPassword(password).every(([, ok]) => ok)
export const soloDigitos = valor => valor.replace(/\D/g, '')
export function separarTelefono(telefono = '') {
  const digitos = soloDigitos(telefono)
  const nacional = digitos.startsWith('549') ? digitos.slice(3) : digitos.startsWith('54') ? digitos.slice(2) : digitos
  if (nacional.length !== 10) return { codigoArea: '', numeroTelefono: nacional }
  const longitudArea = nacional.startsWith('11') ? 2 : nacional.startsWith('2') || nacional.startsWith('3') ? 3 : 4
  return { codigoArea: nacional.slice(0, longitudArea), numeroTelefono: nacional.slice(longitudArea) }
}
export function telefonoValido(area, numero) {
  return /^[1-9]\d{1,3}$/.test(area) && /^\d{6,8}$/.test(numero) && area.length + numero.length === 10 && (area.length === 2 ? area === '11' : area.length === 3 ? /^[23]/.test(area) : /^[23]/.test(area))
}
export const telefonoInternacional = (area, numero) => `+549${area}${numero}`
