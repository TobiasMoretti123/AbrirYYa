
BEGIN;

-- Configuración del almacenamiento de imágenes.
INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'productos',
    'productos',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Permisos exclusivos para administradores.
DROP POLICY IF EXISTS imagenes_productos_admin
ON storage.objects;

CREATE POLICY imagenes_productos_admin
ON storage.objects
FOR ALL TO authenticated
USING (
    bucket_id = 'productos'
    AND (SELECT public.es_admin())
)
WITH CHECK (
    bucket_id = 'productos'
    AND (SELECT public.es_admin())
);

-- Impedir que otras políticas permitan cargar imágenes
-- a clientes que no sean administradores.
DROP POLICY IF EXISTS beta_productos_insert
ON storage.objects;

CREATE POLICY beta_productos_insert
ON storage.objects
AS RESTRICTIVE
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id <> 'productos'
    OR (SELECT public.es_admin())
);

-- Restringir modificaciones.
DROP POLICY IF EXISTS beta_productos_update
ON storage.objects;

CREATE POLICY beta_productos_update
ON storage.objects
AS RESTRICTIVE
FOR UPDATE TO authenticated
USING (
    bucket_id <> 'productos'
    OR (SELECT public.es_admin())
)
WITH CHECK (
    bucket_id <> 'productos'
    OR (SELECT public.es_admin())
);

-- Restringir eliminaciones.
DROP POLICY IF EXISTS beta_productos_delete
ON storage.objects;

CREATE POLICY beta_productos_delete
ON storage.objects
AS RESTRICTIVE
FOR DELETE TO authenticated
USING (
    bucket_id <> 'productos'
    OR (SELECT public.es_admin())
);

-- Bloquear escrituras de usuarios anónimos.
DROP POLICY IF EXISTS beta_productos_anon_insert
ON storage.objects;

CREATE POLICY beta_productos_anon_insert
ON storage.objects
AS RESTRICTIVE
FOR INSERT TO anon
WITH CHECK (bucket_id <> 'productos');

DROP POLICY IF EXISTS beta_productos_anon_update
ON storage.objects;

CREATE POLICY beta_productos_anon_update
ON storage.objects
AS RESTRICTIVE
FOR UPDATE TO anon
USING (bucket_id <> 'productos')
WITH CHECK (bucket_id <> 'productos');

DROP POLICY IF EXISTS beta_productos_anon_delete
ON storage.objects;

CREATE POLICY beta_productos_anon_delete
ON storage.objects
AS RESTRICTIVE
FOR DELETE TO anon
USING (bucket_id <> 'productos');

COMMIT;
