import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizarMinimoEnvioGratis } from '../src/utils/envios.js'

test('Muestra el mínimo recibido desde Supabase y admite cambios de tarifa', () => {
  assert.equal(normalizarMinimoEnvioGratis(50000), 50000)
  assert.equal(normalizarMinimoEnvioGratis('75000.50'), 75000.50)
  assert.equal(normalizarMinimoEnvioGratis(0.01), 0.01)
})
test('No inventa un mínimo promocional si el backend no devuelve un importe válido', () => {
  for (const v of [null, undefined, '', ' ', 'abc', true, 0, -5, Infinity, NaN, 10000000000]) {
    assert.equal(normalizarMinimoEnvioGratis(v), null)
  }
})
