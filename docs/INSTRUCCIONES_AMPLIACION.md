# Ampliación del catálogo
1. Hacé una copia de seguridad de Supabase y del proyecto.
2. Ejecutá supabase/migrations/005_AMPLIAR_CATALOGO.sql en SQL Editor de la instancia existente. No vuelvas a ejecutar supabase/migrations/004_CONFIGURAR_PEDIDOS.sql después, porque reemplazaría la función de compra actualizada.
3. Copiá tu .env.local original. No se incluye en el ZIP.
4. npm install; npm run dev.
5. Probá mixes, ofertas, carrito mixto y actualización de precios con un cliente de prueba.
Los mixes reutilizan las tablas existentes con categoría mix y corte interno Mix. Las ofertas son porcentuales por presentación, activadas/desactivadas manualmente. No hay fechas, precios promocionales fijos ni historial persistente de cambios en esta versión. La vista previa de precios incluye registros inactivos seleccionados. Los pedidos anteriores no se modifican.
