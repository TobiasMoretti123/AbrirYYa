# ABM de usuarios — AbrirYYa

## 1. Requisitos
- Proyecto Supabase configurado con la tabla `public.usuarios` y el trigger `al_registrar_usuario` del proyecto anterior.
- Al menos una cuenta con `es_administrador = true` en `public.usuarios`.
- Tu `.env.local` original, **no incluido en el ZIP**.

## 2. Desplegar la función de servidor (OBLIGATORIO)
El ABM crea, modifica y elimina usuarios en Supabase Auth. Esto **no se puede hacer de manera segura solo desde React**.

Instalá Supabase CLI y autenticate (consultá https://supabase.com/docs/guides/local-development/cli/getting-started ). En la carpeta del proyecto:

```bash
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase functions deploy admin-usuarios --no-verify-jwt
```

El project ref es el subdominio de tu URL Supabase. La opción `--no-verify-jwt` es necesaria para que la función valide por sí misma el token usando `auth.getUser()`, compatible con las claves publicables actuales. **No elimina la verificación de identidad:** cada solicitud comprueba el token y el rol de administrador dentro de la función.

Supabase suministra automáticamente `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `SUPABASE_ANON_KEY` a las funciones desplegadas. Nunca coloques `SERVICE_ROLE_KEY` en React ni en `.env.local`.

## 3. Ejecutar React

```bash
npm install
npm run dev
```

Ingresá como administrador y abrí «Gestionar usuarios». Podrás buscar, listar, agregar, modificar y eliminar desde la misma pantalla. El alta de usuario confirma el correo automáticamente y asigna la contraseña indicada. Si editás el email, también se cambia en Supabase Auth.

## 4. Notas
- No se permite eliminar la propia cuenta desde el ABM ni quitarte tu propio rol de administrador.
- Las contraseñas existentes nunca se muestran; al editar, dejá el campo vacío para conservarla.
- Al eliminar una cuenta, se elimina su perfil mediante `ON DELETE CASCADE`.
- Si se modifica tu propio perfil, recargá la página para ver el nombre actualizado.
- Si tenés triggers, políticas o restricciones personalizadas, probá primero en un proyecto de prueba.
- Las actualizaciones de Auth y del perfil son dos operaciones distintas; si la segunda falla, puede requerirse una corrección manual desde Supabase. Para producción conviene añadir auditoría, manejo de fallos parciales y restricciones transaccionales adicionales.
