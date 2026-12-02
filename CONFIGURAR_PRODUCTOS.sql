-- Ejecutar después de crear y cargar las cuatro tablas del catálogo.
begin;
do $$
declare t text;
begin
 foreach t in array array['vegetales','vegetal_cortes','vegetal_precios','productos'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('grant select, insert, update, delete on public.%I to authenticated',t);
 execute format('drop policy if exists catalogo_admin on public.%I',t);
 execute format('create policy catalogo_admin on public.%I for all to authenticated using ((select public.es_admin())) with check ((select public.es_admin()))',t);
 execute format('drop policy if exists catalogo_lectura on public.%I',t);
 end loop;
end $$;
create policy catalogo_lectura on public.vegetales for select to authenticated using (activo);
create policy catalogo_lectura on public.vegetal_cortes for select to authenticated using (exists(select 1 from public.vegetales v where v.id=vegetal_id and v.activo));
create policy catalogo_lectura on public.vegetal_precios for select to authenticated using (exists(select 1 from public.vegetales v where v.id=vegetal_id and v.activo));
create policy catalogo_lectura on public.productos for select to authenticated using (activo and exists(select 1 from public.vegetales v where v.id=vegetal_id and v.activo));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('productos','productos',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists imagenes_productos_admin on storage.objects;
create policy imagenes_productos_admin on storage.objects for all to authenticated using (bucket_id='productos' and (select public.es_admin())) with check (bucket_id='productos' and (select public.es_admin()));
commit;
