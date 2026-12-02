# AbrirYYa - Validaciones de acceso y usuarios

## Cambios
- Login: email validado y ojito en contraseña; **no exige las reglas nuevas a usuarios existentes para iniciar sesión**.
- Registro público: nombre/apellido, email, contraseña segura con confirmación, celular argentino con prefijo +54 9 y área.
- ABM: mismas reglas para altas y para cambios de contraseña; en edición la contraseña vacía conserva la existente.
- Función Edge `admin-usuarios`: validaciones del lado del servidor para altas/modificaciones.
- Se corrigió `registrarCliente` para devolver `data` a App.jsx.

## Instalación
1. Conservá tu `.env.local` actual; no está incluido en este ZIP.
2. Reemplazá los archivos del proyecto por los del ZIP y ejecutá `npm install` y `npm run dev`.
3. **Obligatorio para el ABM:** desde la raíz del proyecto ejecutá `npx supabase functions deploy admin-usuarios --no-verify-jwt` (desplegar nuevamente la función). La función valida el token y el rol admin internamente.
4. En Supabase Auth activá confirmación de email y configurá longitud/complejidad de contraseña del servidor si está disponible en tu plan.

## Notas
- La validación del formato de email no garantiza que la dirección exista. Supabase Auth puede ocultar si una cuenta ya existe; no implementamos enumeración pública de emails.
- El celular se comprueba por formato, no por titularidad. Para confirmar el número se requiere SMS o WhatsApp.
- Los códigos de área argentinos son variados: la validación implementada es estructural y no verifica contra el padrón completo de prefijos asignados.
- Las cuentas ya creadas pueden conservar contraseñas anteriores; las nuevas reglas se aplican al crear o cambiar contraseña.
- Las cuentas creadas desde el ABM mantienen el comportamiento previo de confirmación administrativa de email; verificá que el correo corresponda al usuario antes de crearlo.
- Las validaciones de registro público son de frontend y Auth; para reglas estrictas de metadatos en registros vía API se requiere un hook/validación del lado del servidor.
