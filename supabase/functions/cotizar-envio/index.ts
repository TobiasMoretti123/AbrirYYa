
import { createClient } from 'npm:@supabase/supabase-js@2'
import { consultarCobertura, type Cobertura } from './cobertura.ts'

// Configuración de respuestas HTTP
const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers':
        'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
}

const reply = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers
    })

// URLs del servicio de mapas
const GEOCODE_URL =
    'https://api.heigit.org/pelias/v1/search'

const DIRECTIONS_URL =
    'https://api.heigit.org/openrouteservice/v2/directions/driving-car'

class CotizacionError extends Error {
    constructor(
        message: string,
        public status = 400, public codigo?: string
    ) {
        super(message)
    }
}

// Obtener las coordenadas de una dirección
async function geocode(
    direccion: string,
    tipo: string,
    apiKey: string
): Promise<[number, number]> {

    const url = new URL(GEOCODE_URL)

    url.searchParams.set('text', direccion)
    url.searchParams.set('boundary.country', 'ARG')
    url.searchParams.set('layers', 'address')
    url.searchParams.set('size', '5')

    const response = await fetch(url, {
        headers: {
            Authorization: apiKey,
            Accept: 'application/json'
        },
        signal: AbortSignal.timeout(15000)
    })

    if (!response.ok) {
        console.error('Error de geocodificación', {
            tipo,
            status: response.status
        })

        throw new CotizacionError(
            `Error de mapas (${tipo}): HTTP ${response.status}`,
            502
        )
    }

    const data = await response.json()

    const resultados = Array.isArray(data.features)
        ? data.features
        : []

    const resultado = resultados.find((feature: any) => {
        const coordenadas = feature.geometry?.coordinates
        const confianza = feature.properties?.confidence

        return (
            feature.properties?.layer === 'address' &&
            typeof confianza === 'number' &&
            Number.isFinite(confianza) &&
            confianza >= 0.8 &&
            Array.isArray(coordenadas) &&
            coordenadas.length === 2 &&
            coordenadas.every(
                (n: unknown) =>
                    typeof n === 'number' &&
                    Number.isFinite(n)
            ) &&
            Math.abs(coordenadas[0]) <= 180 &&
            Math.abs(coordenadas[1]) <= 90
        )
    })

    if (!resultado) {
        console.warn('Dirección no verificada', {
            tipo,
            resultados: resultados.length
        })

        throw new CotizacionError(
            `No se pudo verificar la dirección de ${tipo}. Confirmá la ubicación en el mapa.`, 400, tipo === 'destino' ? 'UBICACION_DESTINO' : 'UBICACION_ORIGEN'
        )
    }

    return resultado.geometry.coordinates
}

// Calcular distancia real por calles
async function calcularDistancia(
    origen: [number, number],
    destino: [number, number],
    apiKey: string
): Promise<number> {

    const response = await fetch(DIRECTIONS_URL, {
        method: 'POST',
        headers: {
            Authorization: apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json'
        },
        body: JSON.stringify({
            coordinates: [origen, destino]
        }),
        signal: AbortSignal.timeout(15000)
    })

    if (!response.ok) {
        console.error('Error al calcular recorrido', {
            status: response.status
        })

        throw new CotizacionError(
            `No se pudo calcular el recorrido: HTTP ${response.status}`,
            502
        )
    }

    const data = await response.json()
    const distancia = data.routes?.[0]?.summary?.distance

    if (
        typeof distancia !== 'number' ||
        !Number.isFinite(distancia) ||
        distancia < 0 ||
        !Number.isSafeInteger(Math.ceil(distancia))
    ) {
        throw new CotizacionError(
            'El servicio de mapas devolvió una distancia inválida.',
            502
        )
    }

    return Math.ceil(distancia)
}

// Función principal
Deno.serve(async (req) => {

    // Solicitudes CORS
    if (req.method === 'OPTIONS') {
        return new Response(null, { headers })
    }

    if (req.method !== 'POST') {
        return reply({
            error: 'Método inválido'
        }, 405)
    }

    try {

        // Configuración de Supabase
        const supabaseUrl = Deno.env.get('SUPABASE_URL')
        const serviceRoleKey = Deno.env.get(
            'SUPABASE_SERVICE_ROLE_KEY'
        )

        if (!supabaseUrl || !serviceRoleKey) {
            return reply({
                error: 'Servicio no configurado correctamente.'
            }, 503)
        }

        const db = createClient(
            supabaseUrl,
            serviceRoleKey,
            {
                auth: {
                    persistSession: false,
                    autoRefreshToken: false
                }
            }
        )

        // Verificar sesión
        const authorization = req.headers.get('Authorization')

        if (!authorization?.match(/^Bearer\s+\S+$/i)) {
            return reply({
                error: 'Iniciá sesión para continuar.'
            }, 401)
        }

        const token = authorization.replace(/^Bearer\s+/i, '')

        const {
            data: { user },
            error: authError
        } = await db.auth.getUser(token)

        if (authError || !user) {
            return reply({
                error: 'Sesión inválida.'
            }, 401)
        }

        // Verificar que sea un cliente
        const {
            data: usuario,
            error: usuarioError
        } = await db
            .from('usuarios')
            .select('es_administrador')
            .eq('id', user.id)
            .single()

        if (
            usuarioError ||
            !usuario ||
            usuario.es_administrador !== false
        ) {
            return reply({
                error: 'Acceso no permitido.'
            }, 403)
        }

        // Obtener datos de la solicitud
        let body

        try {
            body = await req.json()
        } catch {
            return reply({
                error: 'Solicitud inválida.'
            }, 400)
        }

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
            return reply({
                error: 'Solicitud inválida.'
            }, 400)
        }

        if (body.accion === 'direccion') {
            const p = body.ubicacion
            if (!Array.isArray(p) || p.length !== 2 || !p.every(n=>typeof n==='number'&&Number.isFinite(n)) || Math.abs(p[0])>90 || Math.abs(p[1])>180) return reply({error:'Ubicación inválida'},400)
            const key = Deno.env.get('ORS_API_KEY')?.trim()
            if (!key) return reply({error:'Mapas no configurados'},503)
            const {data: permitido,error} = await db.rpc('reservar_cotizacion_envio',{p_cliente:user.id})
            if(error || !permitido) return reply({error:'Esperá un minuto y reintentá'},429)
            const url = new URL('https://api.heigit.org/pelias/v1/reverse')
            url.searchParams.set('point.lat',String(p[0]));url.searchParams.set('point.lon',String(p[1]));url.searchParams.set('size','1')
            const r = await fetch(url,{headers:{Authorization:key,Accept:'application/json'},signal:AbortSignal.timeout(10000)})
            if(!r.ok) return reply({error:'Dirección no disponible'},502)
            const f=(await r.json()).features?.[0]?.properties
            return reply({direccion:typeof f?.label==='string'?f.label:'',exacta:f?.layer==='address'&&!!f?.housenumber})
        }
        const {
            metodo,
            subtotal, ubicacion, direccion: domicilio, referencias
        } = body

        // Validar datos recibidos
        if (
            !['envio', 'retiro'].includes(metodo) ||
            typeof subtotal !== 'number' ||
            !Number.isFinite(subtotal) ||
            subtotal <= 0
        ) {
            return reply({
                error: 'Los datos de la compra son inválidos.'
            }, 400)
        }

        // Obtener configuración de envíos
        const {
            data: config,
            error: configError
        } = await db
            .from('config_envios')
            .select('*')
            .eq('id', true)
            .single()

        if (configError || !config) {
            console.error('Configuración de envíos no disponible')

            return reply({
                error: 'No se pudo obtener la configuración de envíos.'
            }, 503)
        }

        // Verificar disponibilidad del método.
        // No existen restricciones horarias.

        if (metodo === 'envio' && !config.habilitado) {
            return reply({
                error: 'Los envíos a domicilio no están disponibles temporalmente.'
            }, 400)
        }

        if (metodo === 'retiro' && !config.retiro) {
            return reply({
                error: 'El retiro en el local no está disponible.'
            }, 400)
        }

        // Validar dirección de origen
        if (
            typeof config.origen !== 'string' ||
            !config.origen.trim()
        ) {
            return reply({
                error: 'La dirección de origen no está configurada.'
            }, 503)
        }

        // Validar tarifas
        const tarifaBase = Number(config.base)
        const precioKm = Number(config.por_km)
        const gratisDesde = Number(config.gratis_desde)
        if (
            config.base == null ||
            config.por_km == null ||
            config.gratis_desde == null ||
            !Number.isFinite(gratisDesde) ||
            gratisDesde <= 0 ||
            !Number.isFinite(tarifaBase) ||
            !Number.isFinite(precioKm) ||
            tarifaBase < 0 ||
            precioKm < 0
        ) {
            return reply({
                error: 'Las tarifas de envío no están configuradas correctamente.'
            }, 503)
        }

        let cobertura: Cobertura | null = null
        let destinoFinal: [number, number] | null = null
        let distancia_m = 0
        let direccion = config.origen.trim()

        // Calcular envío a domicilio
        if (metodo === 'envio') {

            if(typeof domicilio !== 'string' || !domicilio.trim() || domicilio.length>500 || (referencias!=null && (typeof referencias!=='string'||referencias.length>300))) return reply({error:'Confirmá el domicilio'},400)
            direccion=domicilio.trim()+(referencias?.trim()?' — Referencias: '+referencias.trim():'')
            if(!ubicacion) return reply({error:'Confirmá la ubicación en el mapa'},400)

            // Obtener API Key
            const apiKey = Deno.env.get('ORS_API_KEY')?.trim()

            if (!apiKey) {
                return reply({
                    error: 'Servicio de mapas no configurado.'
                }, 503)
            }

            // Limitar consultas a la API
            const {
                data: permitido,
                error: limiteError
            } = await db.rpc(
                'reservar_cotizacion_envio',
                {
                    p_cliente: user.id
                }
            )

            if (limiteError) {
                console.error('Error al comprobar límite de consultas')

                return reply({
                    error: 'No se pudo comprobar la disponibilidad del servicio.'
                }, 503)
            }

            if (!permitido) {
                return reply({
                    error: 'Demasiadas consultas. Esperá un minuto y reintentá.'
                }, 429)
            }

            // La cobertura se determina por coordenadas, nunca por el texto del domicilio.
            const puntoValido = (p: unknown): p is [number, number] => Array.isArray(p) && p.length === 2 && p.every(n => typeof n === 'number' && Number.isFinite(n)) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180
            if (!puntoValido(ubicacion)) return reply({error:'Ubicación inválida'},400)

            try {
                cobertura = await consultarCobertura(ubicacion[0], ubicacion[1])
            } catch {
                return reply({error:'No pudimos verificar la zona de entrega. Intentá nuevamente en unos segundos.'},503)
            }
            if (!cobertura) {
                return reply({error:'Por el momento hacemos envíos únicamente dentro del AMBA. Podés elegir retiro en el local si está disponible.', codigo:'FUERA_COBERTURA'},400)
            }

            const origen = /\bArgentina\b/i.test(config.origen)
                ? config.origen.trim()
                : `${config.origen.trim()}, Argentina`
            const origenGuardado = [config.origen_lat, config.origen_lng]
            const coordenadasOrigen = puntoValido(origenGuardado)
                ? [origenGuardado[1], origenGuardado[0]] as [number, number]
                : await geocode(origen, 'origen', apiKey)

            destinoFinal = [ubicacion[1], ubicacion[0]]
            distancia_m = await calcularDistancia(coordenadasOrigen, destinoFinal, apiKey)
        }

        // La misma función SQL se usa al cotizar y al confirmar el pedido.
        // El subtotal recibido es sólo una estimación; al comprar se recalcula
        // desde productos, cantidades y descuentos registrados en la base.
        const { data: costo, error: costoError } = await db.rpc('calcular_costo_envio_amba', {
            p_metodo: metodo,
            p_zona: cobertura?.zona ?? null,
            p_subtotal: subtotal,
            p_base: config.base,
            p_por_km: config.por_km,
            p_distancia_m: distancia_m,
            p_gratis_desde: config.gratis_desde
        })
        const precio = Number(costo)
        if (costoError || costo == null || !Number.isFinite(precio) || precio < 0) {
            return reply({error:'No se pudo calcular el costo de envío.'},503)
        }

        // Guardar cotización
        const {
            data: cotizacion,
            error: cotizacionError
        } = await db
            .from('cotizaciones_envio')
            .insert({
                cliente_id: user.id,
                metodo,
                direccion,
                distancia_m,
                precio,
                destino_lat: destinoFinal?.[1] ?? null,
                destino_lng: destinoFinal?.[0] ?? null,
                zona_envio: cobertura?.zona ?? null,
                municipio_envio: cobertura?.municipio ?? null,
                version: config.version
            })
            .select(
                'id, precio, distancia_m, vence, direccion, zona_envio, municipio_envio'
            )
            .single()

        if (cotizacionError || !cotizacion) {
            console.error('Error al guardar cotización', {
                codigo: cotizacionError?.code
            })

            return reply({
                error: 'No se pudo guardar la cotización.'
            }, 503)
        }

        // Respuesta exitosa
        return reply({ ...cotizacion, gratis_desde: gratisDesde })

    } catch (error) {

        if (error instanceof CotizacionError) {
            console.error('Error de cotización:', error.message)

            return reply({
                error: error.message, codigo: error.codigo
            }, error.status)
        }

        if (
            error instanceof Error &&
            ['TimeoutError', 'AbortError'].includes(error.name)
        ) {
            console.error('Tiempo de espera agotado')

            return reply({
                error: 'El servicio de mapas está tardando demasiado. Reintentá en unos segundos.'
            }, 504)
        }

        console.error('Error inesperado en cotizar-envio', {
            tipo: error instanceof Error
                ? error.name
                : 'Desconocido'
        })

        return reply({
            error: 'No se pudo calcular el envío. Reintentá en unos segundos.'
        }, 500)
    }
})
