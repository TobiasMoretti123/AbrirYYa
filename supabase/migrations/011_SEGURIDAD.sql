-- Aplicar en la instancia existente tras revisar políticas personalizadas.
begin;
alter table public.usuarios enable row level security;
revoke insert, update, delete, truncate, references, trigger on public.usuarios from public, anon, authenticated;
grant select on public.usuarios to authenticated;
revoke all on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;
revoke all on function public.crear_perfil_usuario() from public, anon, authenticated;
commit;
notify pgrst, 'reload schema';
