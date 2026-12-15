import test from 'node:test'
import assert from 'node:assert/strict'
import { clasificarUbicacion, consultarCobertura } from '../supabase/functions/cotizar-envio/cobertura.ts'

const geo = (provincia, departamento) => ({
    provincia: { id: provincia },
    departamento: { nombre: departamento },
})
const promocion = ['Avellaneda', 'Lanús']
const resto = [
    'Almirante Brown', 'Berazategui', 'Berisso', 'Brandsen', 'Campana',
    'Cañuelas', 'Ensenada', 'Escobar', 'Esteban Echeverría', 'Exaltación de la Cruz',
    'Ezeiza', 'Florencio Varela', 'General Las Heras', 'General Rodríguez',
    'General San Martín', 'Hurlingham', 'Ituzaingó', 'José C. Paz', 'La Matanza',
    'La Plata', 'Lomas de Zamora', 'Luján', 'Malvinas Argentinas', 'Marcos Paz',
    'Merlo', 'Moreno', 'Morón', 'Pilar', 'Presidente Perón', 'Quilmes',
    'San Fernando', 'San Isidro', 'San Miguel', 'San Vicente', 'Tigre',
    'Tres de Febrero', 'Vicente López', 'Zárate'
]
test('Sólo Avellaneda y Lanús (provincia de Buenos Aires) son promocionales', () => {
    for (const partido of promocion) {
        assert.deepEqual(clasificarUbicacion(geo('06', partido)), {
            zona: 'promocion', municipio: partido,
        })
    }
    assert.equal(clasificarUbicacion(geo('86', 'Avellaneda')), null)
})
test('Los restantes 38 partidos del AMBA pagan por distancia', () => {
    assert.equal(new Set(resto).size, 38)
    for (const partido of resto) {
        assert.deepEqual(clasificarUbicacion(geo('06', partido)), {
            zona: 'amba', municipio: partido,
        })
    }
})
test('Toda CABA pertenece a la promoción', () => {
    assert.deepEqual(clasificarUbicacion(geo('02', 'Comuna 4')), { zona: 'promocion', municipio: 'CABA' })
})
test('Normaliza tildes, mayúsculas y abreviaturas oficiales', () => {
    assert.equal(clasificarUbicacion(geo('06', 'LANUS')).municipio, 'Lanús')
    assert.equal(clasificarUbicacion(geo('06', 'Gral. San Martín')).municipio, 'General San Martín')
    assert.equal(clasificarUbicacion(geo('06', 'JOSE C PAZ')).municipio, 'José C. Paz')
})
test('Rechaza lugares fuera del AMBA', () => {
    assert.equal(clasificarUbicacion(geo('06', 'General Pueyrredón')), null)
    assert.equal(clasificarUbicacion(geo('14', 'Capital')), null)
    assert.equal(clasificarUbicacion(geo(null, null)), null)
})
test('Una respuesta incompleta no autoriza entrega', () => {
    assert.throws(() => clasificarUbicacion({}))
    assert.throws(() => clasificarUbicacion(geo('06', null)))
    assert.throws(() => clasificarUbicacion(geo(undefined, 'Avellaneda')))
})
test('Consulta Georef con las coordenadas, sin domicilio ni subtotal', async t => {
    t.mock.method(globalThis, 'fetch', async url => {
        const parsed = new URL(url)
        assert.equal(parsed.hostname, 'apis.datos.gob.ar')
        assert.equal(parsed.pathname, '/georef/api/v2.0/ubicacion')
        assert.equal(parsed.searchParams.get('lat'), '-34.66')
        assert.equal(parsed.searchParams.get('lon'), '-58.36')
        return Response.json({ ubicacion: geo('06', 'Avellaneda') })
    })
    assert.deepEqual(await consultarCobertura(-34.66, -58.36), { zona: 'promocion', municipio: 'Avellaneda' })
})
test('Si Georef falla no se inventa una zona', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response(null, {status: 503}))
    await assert.rejects(consultarCobertura(-34.66, -58.36))
})
