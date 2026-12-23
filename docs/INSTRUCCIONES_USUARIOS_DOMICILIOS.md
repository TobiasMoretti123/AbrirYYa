# Usuarios, domicilios y registro

Parche incremental sobre Pedidos Simplificados. No incluye el archivo de contactos (conserva tus números), migraciones anteriores ni secretos. Requiere haber aplicado la migración 022_DOMICILIOS_Y_COORDINACION.sql.

## Instalación (orden importante)
1. Hacer copia de seguridad de la base y del proyecto; probar primero en una instancia de prueba si es posible.
2. Descomprimir en la raíz del proyecto, conservando estructura y reemplazando los archivos incluidos.
3. Desde PowerShell en la raíz vinculada al proyecto Supabase correcto:
   `supabase functions deploy admin-usuarios`
   No modificar secretos ni desactivar la verificación de sesión.
4. En Supabase > SQL Editor ejecutar una sola vez el contenido de `supabase/migrations/023_VALIDAR_ALTA_USUARIOS.sql`. La migración reemplaza la función de alta, no borra ni modifica usuarios existentes. **Desplegar la función antes de aplicar la migración**: la función anterior no envía los metadatos de alta administrativa. Si el proyecto todavía no tiene 022, aplicarla antes de desplegar este parche.
5. Ejecutar `npm run dev` y `npm run build` antes de publicar.

## Cambios
- Teléfono: prefijo fijo +54 9, área y número en un único grupo visual; guion antes de los cuatro últimos dígitos al salir del campo. El almacenamiento continúa sin separadores. Se valida el formato, no la existencia del número ni la asignación exacta del área.
- ABM: el cliente puede tener domicilio opcional como antes; si se activa el campo de domicilio se debe seleccionar o guardar manualmente. Provincia, partido/departamento, calle, altura, referencias. Si no está verificado, sólo permite coordinar, no cotizar automáticamente. Se preservan dirección y referencias de las cuentas existentes. El rol administrador no requiere domicilio ni teléfono.
- La función de administración lista y almacena los nuevos campos y limpia coordenadas anteriores si cambia el domicilio o la selección. Mantiene comprobación de rol servidor y no recorta contraseñas. Editar únicamente el domicilio no confirma un correo pendiente. Los cambios administrativos de correo y las altas por administrador siguen requiriendo verificar la identidad fuera de la app.
- Registro público: campos compactos, validación de datos también en el servicio y en el trigger, confirmación de correo sin reenvíos accidentales; no se toman roles del metadata público. La pantalla de confirmación evita revelar si una cuenta ya existía.
- Mantener VITE_REGISTRO_PUBLICO=false y desactivar registro nuevo en Authentication durante beta privada. Este parche no cambia la configuración de Auth. Para la apertura pública revisar confirmación de correo, política de contraseñas (mínimo 8, mayúscula, minúscula, número y símbolo si el plan lo admite), límites de correo y signup. El cliente nunca recibe claves de servicio.
- La función de administración todavía usa Auth y actualización de perfil en operaciones separadas; si falla la segunda, verificar ambos registros antes de reintentar.

## Pruebas locales
- Alta cliente con dirección seleccionada, sin verificar y sin dirección; modificar dirección y referencias. Comprobar cotización al iniciar sesión con la cuenta.
- Modificar sólo nombre de usuario existente; comprobar domicilio y referencias conservados.
- Alta admin sin dirección ni teléfono; el admin no puede degradarse ni borrarse a sí mismo.
- En entorno de pruebas con signup público habilitado: probar correo sin confirmar, email repetido, teléfono mal formado, contraseña débil y dirección ausente; comprobar inicio de sesión luego de confirmación. No abrir el registro del entorno beta para probarlo.
- Revisar las cuentas ya existentes: la nueva validación no arregla datos históricos automáticamente.

66 pruebas unitarias y renderizado React con datos simulados aprobados. No se ejecutó la migración sobre Supabase, ni se desplegó la función, ni se ejecutó un build completo / navegador en el entorno de preparación.
