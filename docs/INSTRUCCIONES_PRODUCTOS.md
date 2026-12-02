# Productos
1. Ejecutar las cuatro consultas de creación y carga del catálogo de la conversación, si aún no se hicieron.
2. Ejecutar supabase/migrations/002_CONFIGURAR_PRODUCTOS.sql en SQL Editor. Reutiliza public.es_admin() del ABM existente.
3. Copiar el .env.local original al proyecto. npm install y npm run dev.
4. Iniciar sesión como administrador: Gestionar productos. Crear vegetal, corte, precio y presentación en ese orden. Las imágenes son públicas; solo administradores pueden subirlas. Cada imagen se comparte entre pesos del mismo corte. Los precios se comparten entre cortes.
5. Probar con una cuenta cliente: no debe aparecer Gestión y las escrituras directas deben ser rechazadas por RLS.
Las bajas físicas de vegetales/cortes/precios con referencias se bloquean. Eliminar presentaciones primero o desactivar. Las imágenes reemplazadas permanecen en Storage; revisar antes de limpiar manualmente. No se han modificado los datos de Supabase desde este entorno.
