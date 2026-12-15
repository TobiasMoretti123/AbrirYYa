# Ubicaciones de entrega
1. Conservar .env.local y .git del proyecto original. Ejecutar npm install (actualiza package-lock.json con Leaflet).
2. Aplicar 016_UBICACIONES.sql en SQL Editor después de 015. Hacer copia de seguridad antes.
3. Ejecutar npx supabase functions deploy cotizar-envio.
4. En Configuración de envíos confirmar el punto de origen en el mapa y guardar. Mantener tarifas y cobertura.
5. Probar domicilio exacto, domicilio no encontrado, GPS, cambio de dirección, retiro y pedido fuera de cobertura. El administrador puede abrir la ubicación guardada.
El mapa usa teselas públicas de OpenStreetMap para pruebas de bajo volumen; revisar su política de uso y contratar un proveedor adecuado antes de escalar. GPS requiere HTTPS o localhost y permiso. El marcador debe corresponder a la dirección escrita. El backend calcula distancia y precio; SQL recalcula el subtotal y verifica la cotización. No se verificó la ejecución contra Supabase.
