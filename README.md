# AbrirYYa
Tienda de vegetales y mixes listos para cocinar. React, Vite y Supabase.

## Desarrollo local
1. Copiar `.env.example` a `.env.local` y completar URL y clave pública de Supabase (nunca service_role).
2. `npm ci`
3. `npm run dev`

## Base de datos
Los scripts históricos están en `supabase/migrations/`, numerados por dependencia aproximada. Son scripts para SQL Editor, no migraciones CLI verificadas. No ejecutar todos sobre una instancia existente: pueden reemplazar funciones actuales. El catálogo original requiere tablas y datos previos que no están definidos completamente en el ZIP. Ver `docs/SEGURIDAD.md`.

## Seguridad
Mantener secretos fuera de Git. El control de acceso reside en Supabase. Para la instancia existente, revisar y aplicar únicamente `011_SEGURIDAD.sql` si las actualizaciones anteriores ya están instaladas. Probar con cuentas de cliente y administrador.
