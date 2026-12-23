import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {celularArgentinoValido,domicilioValido} from '../supabase/functions/_shared/perfiles.mjs'
import {formatearTelefono,formatearNumero,telefonoInternacional,telefonoValido, passwordValida} from '../src/utils/validaciones.js'

const seleccion={calle:'Calle de prueba',numero:'123',provincia:'06',departamento:'06035',calle_id:'0603500001234'}
test('teléfono visible con guion pero almacenamiento internacional sin separadores',()=>{
 assert.equal(formatearNumero('12345678'),'1234-5678')
 assert.equal(formatearTelefono('+5491112345678'),'+54 9 11 1234-5678')
 assert.equal(telefonoInternacional('11','12345678'),'+5491112345678')
 assert.ok(telefonoValido('11','12345678'))
 assert.ok(celularArgentinoValido('+5491112345678'))
 assert.ok(celularArgentinoValido('+5492231234567'))
 assert.ok(celularArgentinoValido('+5492923123456'))
 for(const v of ['+54 9 11 1234-5678','+5490012345678','1234','+54911123456789',null]) assert.equal(celularArgentinoValido(v),false)
})
test('domicilio completo se conserva; manual sólo para coordinar; alta administrativa opcional',()=>{
 assert.ok(domicilioValido('Calle de prueba 123, Avellaneda',seleccion,'Piso 2',true))
 assert.ok(domicilioValido('Calle de prueba 123',null,'',true))
 assert.ok(domicilioValido('',null,'',false))
 assert.equal(domicilioValido('',null,'',true),false)
 assert.equal(domicilioValido('',seleccion,'',false),false)
 assert.equal(domicilioValido('',null,'Piso 2',false),false)
 assert.equal(domicilioValido('Dirección',{...seleccion,lat:0},'',true),false)
 assert.equal(domicilioValido('Dirección',{...seleccion,numero:'0'},'',true),false)
 assert.equal(domicilioValido('Dirección',null,'a'.repeat(301),true),false)
})
test('alta desde administrador no recorta la contraseña y valida domicilio antes de Auth',()=>{
 const fuente=readFileSync(new URL('../supabase/functions/admin-usuarios/index.ts',import.meta.url),'utf8')
 assert.match(fuente,/password = typeof datos.password === 'string' \? datos.password/)
 assert.ok(passwordValida(' Abc123! '))
 assert.match(fuente,/app_metadata: \{ alta_abriryya:/)
 assert.ok(fuente.indexOf('!domicilioValido(')<fuente.indexOf('admin.auth.admin.createUser('))
 assert.match(fuente,/referencias:perfil.referencias/)
 assert.match(fuente,/domicilio_busqueda:perfil.domicilio_busqueda/)
})
test('alta pública se valida en trigger sin conceder roles desde metadata',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/023_VALIDAR_ALTA_USUARIOS.sql',import.meta.url),'utf8')
 assert.match(sql,/new.raw_app_meta_data->>'alta_abriryya'/)
 assert.match(sql,/procedimiento is distinct from 'cliente' and dir is null/)
 assert.match(sql,/values\(new.id,nombre_ing,apellido_ing,new.email,dir,tel,false,busqueda,refs\)/)
 assert.doesNotMatch(sql,/drop table|delete from|truncate table/i)
})
