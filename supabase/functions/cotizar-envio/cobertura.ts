// Fuente: https://www.argentina.gob.ar/dami/centro/amba
// CABA y 40 partidos bonaerenses. Se usan los límites administrativos,
// no la localidad escrita por el cliente ni una distancia en línea recta.
const PARTIDOS = [
    'Almirante Brown', 'Avellaneda', 'Berazategui', 'Berisso', 'Brandsen',
    'Campana', 'Cañuelas', 'Ensenada', 'Escobar', 'Esteban Echeverría',
    'Exaltación de la Cruz', 'Ezeiza', 'Florencio Varela', 'General Las Heras',
    'General Rodríguez', 'General San Martín', 'Hurlingham', 'Ituzaingó',
    'José C. Paz', 'La Matanza', 'La Plata', 'Lanús', 'Lomas de Zamora',
    'Luján', 'Malvinas Argentinas', 'Marcos Paz', 'Merlo', 'Moreno', 'Morón',
    'Pilar', 'Presidente Perón', 'Quilmes', 'San Fernando', 'San Isidro',
    'San Miguel', 'San Vicente', 'Tigre', 'Tres de Febrero', 'Vicente López',
    'Zárate'
] as const

function normalizar(nombre: string): string {
    return nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim()
        .replace(/^gral\s+/, 'general ')
}
const nombres = new Map<string, string>(PARTIDOS.map(p => [normalizar(p), p]))

export type Cobertura = {
    zona: 'promocion' | 'amba'
    municipio: string
}

type UbicacionGeoref = {
    provincia?: { id?: string | null }
    departamento?: { nombre?: string | null }
}

// Devuelve null para una ubicación fuera de la cobertura.
// Lanza error si la respuesta no permite determinar la cobertura.
export function clasificarUbicacion(ubicacion: UbicacionGeoref): Cobertura | null {
    if (!ubicacion || typeof ubicacion !== 'object' || !ubicacion.provincia ||
        !('id' in ubicacion.provincia)) {
        throw Error('Respuesta geográfica incompleta')
    }
    const provincia = ubicacion.provincia.id
    if (provincia === null) return null
    if (typeof provincia !== 'string' || !/^\d{2}$/.test(provincia)) {
        throw Error('Provincia no verificable')
    }
    if (provincia === '02') return { zona: 'promocion', municipio: 'CABA' }
    // Buenos Aires (06). No confundir con partidos homónimos de otra provincia.
    if (provincia !== '06') return null
    const departamento = ubicacion.departamento?.nombre
    if (typeof departamento !== 'string' || !departamento.trim()) {
        throw Error('Partido no verificable')
    }
    const municipio = nombres.get(normalizar(departamento))
    if (!municipio) return null
    return {
        zona: municipio === 'Avellaneda' || municipio === 'Lanús' ? 'promocion' : 'amba',
        municipio,
    }
}

// API pública Georef de Datos Argentina: entidades que contienen un punto.
// https://www.argentina.gob.ar/node/473638
export async function consultarCobertura(lat: number, lng: number): Promise<Cobertura | null> {
    const url = new URL('https://apis.datos.gob.ar/georef/api/v2.0/ubicacion')
    url.searchParams.set('lat', String(lat))
    url.searchParams.set('lon', String(lng))
    const r = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000)
    })
    if (!r.ok) throw Error('Servicio de cobertura no disponible')
    const data = await r.json()
    return clasificarUbicacion(data.ubicacion)
}
