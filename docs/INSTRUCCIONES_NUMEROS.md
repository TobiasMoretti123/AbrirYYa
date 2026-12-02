# Numeración de pedidos
Si ya aplicaste supabase/migrations/006_ESTADOS_PEDIDOS.sql, ejecutá solamente supabase/migrations/007_NUMEROS_PEDIDOS.sql en Supabase SQL Editor. Si todavía no aplicaste los estados, ejecutá primero supabase/migrations/006_ESTADOS_PEDIDOS.sql.
Conservá .env.local. Ejecutá npm install y npm run dev.
Los pedidos existentes se numeran por fecha de creación (UUID como desempate). Los nuevos reciben un número único automáticamente. Las secuencias pueden dejar saltos si una transacción falla. No se cambian UUID, estados, importes ni detalles. La fecha se muestra en la zona horaria del navegador, sin segundos.
Probá buscar #000001, 000001 o 1, consultar Mis pedidos y crear un pedido nuevo.
