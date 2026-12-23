export class Usuario {
  constructor({ id, nombre, apellido, email, es_administrador = false }) {
    this.id = id
    this.nombre = nombre
    this.apellido = apellido
    this.email = email
    this.esAdministrador = es_administrador
  }
}

export class Cliente extends Usuario {
  constructor(datos) {
    super({ ...datos, es_administrador: false })
    this.direccion = datos.direccion
    this.domicilioBusqueda = datos.domicilio_busqueda ?? null
    this.telefono = datos.telefono
    this.ubicacion = datos.latitud != null && datos.longitud != null ? [datos.latitud, datos.longitud] : null
    this.referencias = datos.referencias || ""
  }
}

export class Administrador extends Usuario {
  constructor(datos) {
    super({ ...datos, es_administrador: true })
  }
}

export function crearUsuarioDesdePerfil(perfil) {
  return perfil.es_administrador ? new Administrador(perfil) : new Cliente(perfil)
}
