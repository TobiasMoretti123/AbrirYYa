# Mensajes de error en español — AbrirYYa

Se agregó `src/utils/mensajesError.js` como traductor central de errores de Supabase. Login, registro, ABM y App lo utilizan para mostrar textos comprensibles y evitar detalles técnicos.

## Instalación
1. Copiá los archivos de este ZIP sobre tu proyecto actual.
2. Conservá tu archivo `.env.local` (no se incluye en el ZIP).
3. Ejecutá `npm install` y `npm run dev`.
4. Volvé a desplegar la función administrativa para que tampoco envíe mensajes internos al navegador:
   `npx supabase functions deploy admin-usuarios --no-verify-jwt`

La función comprueba el token y el rol de administrador en el servidor. No cambies ese control.

## Comportamiento
- Login incorrecto: «El correo o la contraseña no son correctos…».
- Correo sin confirmar: explicación para revisar el correo y spam.
- Correo existente: respuesta prudente, sin prometer que Supabase siempre informa duplicados.
- Contraseña débil, límites de intentos, sesión vencida, conexión y permisos: mensajes claros.
- Errores desconocidos: mensajes generales sin SQL, identificadores ni trazas internas.

Los controles de seguridad de Supabase se mantienen: esto solo cambia la presentación de errores. En el registro público, Supabase Auth puede responder sin revelar si el correo ya existe, según su configuración.

## Pruebas sugeridas
- Ingresar una contraseña equivocada.
- Probar un correo sin confirmar.
- Desconectar internet e intentar ingresar.
- Crear un usuario duplicado desde el ABM.
- Intentar modificar con una contraseña débil.
- Revisar errores de permisos y sesión.

No se pudo ejecutar una compilación local porque las dependencias npm no estaban disponibles en la caché de este entorno.
