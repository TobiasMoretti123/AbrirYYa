import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {importeTarifa,validarTarifas,mismosImportes,ejemploTarifa10Km,errorTarifas} from '../src/utils/tarifasEnvio.js'

test('acepta importes argentinos con coma, punto y hasta dos decimales',()=>{
 assert.equal(importeTarifa('1500,50'),1500.5)
 assert.equal(importeTarifa('0'),0)
 assert.equal(importeTarifa('9999999999.99'),9999999999.99)
 assert.equal(importeTarifa('0.01',0.01),0.01)
})
test('rechaza importes ambiguos o fuera de rango',()=>{
 for(const n of [null,undefined,'',' ','-1','2e3','1.000,25','1,000','1.234','Infinity',Infinity,NaN,true,'10000000000.00'])
   assert.equal(importeTarifa(n),null)
 assert.equal(importeTarifa(0,0.01),null)
})
test('valida los tres importes y conserva la promoción geográfica',()=>{
 assert.deepEqual(validarTarifas({base:'1500',por_km:'350,25',gratis_desde:'50000'}),{base:1500,por_km:350.25,gratis_desde:50000})
 assert.equal(validarTarifas({base:'0',por_km:'0',gratis_desde:'50000'}),null)
 assert.equal(validarTarifas({base:'0',por_km:'250',gratis_desde:'0'}),null)
 assert.equal(validarTarifas({base:'0',por_km:'250',gratis_desde:'50000'}).por_km,250)
})
test('ejemplo de diez kilómetros y comparación de cambios',()=>{
 const t=validarTarifas({base:'1500,01',por_km:'350,25',gratis_desde:'50000'})
 assert.equal(ejemploTarifa10Km(t),5002.51)
 assert.equal(ejemploTarifa10Km(null),null)
 assert.equal(mismosImportes(t,{base:'1500.01',por_km:'350.25',gratis_desde:'50000'}),true)
 assert.equal(mismosImportes(t,{...t,gratis_desde:60000}),false)
})
test('SQL mantiene acceso restringido, controla versión y sólo cambia tarifas',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/024_GESTION_TARIFAS_ENVIOS.sql',import.meta.url),'utf8')
 assert.equal((sql.match(/not coalesce\(public\.es_admin\(\),false\)/g)||[]).length,2)
 assert.match(sql,/revoke all on public\.config_envios from public,anon,authenticated/)
 assert.match(sql,/set base=p_base,por_km=p_por_km,gratis_desde=p_gratis_desde/)
 assert.match(sql,/where id=true for update/)
 assert.match(sql,/c\.version is distinct from p_version/)
 assert.match(sql,/p_base<>trunc\(p_base,2\)/)
 assert.doesNotMatch(sql,/set (origen|retiro|habilitado|version|zona_envio)/)
 assert.match(errorTarifas({code:'40001'}),/Recargá/)
})
