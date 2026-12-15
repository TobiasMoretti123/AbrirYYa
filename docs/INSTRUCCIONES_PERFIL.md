# Actualización de perfil y domicilio
1. Respaldar proyecto y base de datos. Ejecutar solamente 017_PERFIL_CLIENTE.sql en SQL Editor si 016 ya está instalada.
2. Desplegar `npx supabase functions deploy cotizar-envio` y `npx supabase functions deploy admin-usuarios`.
3. Ejecutar `npm install`, `npm run build` y `npm run dev` en Windows.
4. Probar registro sin dirección, Mi perfil, mapa, GPS, dirección sugerida y corrección manual, guardado, recarga, carrito habitual y alternativo, retiro y compra. Verificar que pedidos anteriores no cambian.
La búsqueda inversa es tentativa: si no responde, el cliente puede completar una sola dirección textual después de seleccionar el punto. Las referencias se incorporan a la dirección de la cotización y del pedido. El límite existente de consultas se comparte con la búsqueda inversa. No se modificó la fórmula de tarifas ni la validación de precios del pedido.
