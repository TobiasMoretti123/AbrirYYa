# Ofertas integradas
Conservar .env.local de la instalación anterior. Ejecutar npm install y npm run dev.
Si supabase/migrations/005_AMPLIAR_CATALOGO.sql ya fue aplicado, no ejecutar SQL adicional.
Gestionar ofertas sigue disponible para administradores. Las promociones aparecen en Productos y Mixes y se aplican automáticamente al carrito. El servidor valida el precio al confirmar; si cambió, quitar la presentación y volver a seleccionarla desde el catálogo actualizado.
