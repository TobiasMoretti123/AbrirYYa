# Revisión estática de seguridad

## Hallazgos y acciones
- Alta (preventiva): la tabla usuarios no revocaba explícitamente escritura a roles de API. RLS limita acceso en los scripts aportados, pero políticas antiguas podrían ampliar permisos. 011_SEGURIDAD.sql revoca escritura directa y restringe ejecución de funciones de perfil. La Edge Function usa service_role y no depende de esos permisos.
- Media: supabase/.temp estaba versionada; contiene metadatos de conexión. Se excluyó del ZIP y se agregó una regla al .gitignore. Revisar historial remoto y rotar cualquier secreto real encontrado. No se encontró .env.local en el historial local aportado. No se certifica el historial remoto.
- Media: registro público valida datos en React, pero llamadas directas a Auth pueden omitir esas validaciones. Configurar política de contraseña, confirmación de correo y límites de solicitudes en Supabase; agregar validación de perfil en servidor tras revisar compatibilidad con alta de administradores (usa valores temporales).
- Media: ABM realiza cambios Auth y perfil en operaciones separadas; un fallo intermedio puede dejar inconsistencias. También existe riesgo de concurrencia en cambios de roles. Requiere diseño y pruebas adicionales.
- Baja: CORS de Edge Function permite cualquier origen; exige token válido y rol admin. Restringir a dominios de producción cuando estén definidos.
- Positivo: pedidos calculan precios en servidor, verifican cantidades y propiedad; reseñas solo se guardan en pedidos propios entregados; cambio de estado exige admin; catálogo usa RLS; secretos de Edge Function se leen del entorno.

## Pendientes de verificación
No se accedió a Supabase ni GitHub. No se verificaron políticas reales, secretos remotos, configuración Auth, ni dependencias contra una base actualizada de avisos. No se ejecutó compilación ni pruebas de integración. El resultado no es una certificación de seguridad.

## Pruebas
Con dos clientes y un administrador: intentar leer pedidos ajenos, escribir directamente usuarios/pedidos, modificar precios como cliente, enviar precio manipulado, calificar pedido no entregado y llamar ABM sin rol. Todas las operaciones indebidas deben fallar. Confirmar compras y ABM legítimos. Ejecutar npm ci, npm run build, npm audit desde una conexión habilitada.

## Actualización Git
Conservar .git y .env.local originales localmente. Mover los SQL y documentos antiguos fuera de la raíz (no duplicarlos). Ejecutar git rm -r --cached --ignore-unmatch supabase/.temp, git add -A, git status, revisar cambios y luego commit/push. Esto no borra el historial anterior.
