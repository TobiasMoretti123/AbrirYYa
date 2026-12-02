begin;
alter table public.pedidos add column if not exists resena_estrellas integer check(resena_estrellas between 1 and 5);
alter table public.pedidos add column if not exists resena_comentario text check(char_length(resena_comentario)<=500);
create or replace function public.guardar_resena_pedido(p_id uuid,p_estrellas integer,p_comentario text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_estrellas is null or p_estrellas not between 1 and 5 or char_length(coalesce(p_comentario,''))>500 then raise exception 'Reseña inválida'; end if;
 update public.pedidos set resena_estrellas=p_estrellas,resena_comentario=btrim(coalesce(p_comentario,'')) where id=p_id and cliente_id=auth.uid() and estado='Entregado';
 if not found then raise exception 'Acceso no permitido'; end if;
end $$;
revoke all on function public.guardar_resena_pedido(uuid,integer,text) from public,anon;
grant execute on function public.guardar_resena_pedido(uuid,integer,text) to authenticated;
commit;
notify pgrst,'reload schema';
