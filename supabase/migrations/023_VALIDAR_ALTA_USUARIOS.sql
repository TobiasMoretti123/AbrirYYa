-- Desplegar primero admin-usuarios actualizado; aplicar después de 022.
-- No cambia cuentas existentes ni habilita el registro público.
begin;
create or replace function public.crear_perfil_usuario()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 m jsonb := coalesce(new.raw_user_meta_data,'{}'::jsonb);
 procedimiento text := new.raw_app_meta_data->>'alta_abriryya';
 nombre_ing text := trim(coalesce(m->>'nombre',''));
 apellido_ing text := trim(coalesce(m->>'apellido',''));
 dir text := nullif(trim(m->>'direccion'),'');
 tel text := nullif(trim(m->>'telefono'),'');
 refs text := nullif(trim(m->>'referencias'),'');
 busqueda jsonb := nullif(m->'domicilio_busqueda','null'::jsonb);
begin
 -- La única excepción a datos de cliente es el alta autenticada por el
 -- servidor. Los metadatos públicos jamás conceden roles.
 if length(nombre_ing) not between 2 and 100 or length(apellido_ing) not between 2 and 100
   or new.email is null or length(new.email)>254 or new.email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$'
   or length(coalesce(dir,''))>500 or length(coalesce(refs,''))>300
   or (busqueda is not null and (dir is null or not public.domicilio_busqueda_valida(busqueda)))
   or (dir is null and refs is not null)
 then raise exception 'Datos de registro inválidos'; end if;
 if procedimiento='administrador' then
   -- Perfil temporal sin privilegios; admin-usuarios completa el rol.
   dir:=null; tel:='__alta_admin__'; refs:=null; busqueda:=null;
 else
   if tel is null or tel !~ '^\+549(11[0-9]{8}|[23][0-9]{9})$'
     or (procedimiento is distinct from 'cliente' and dir is null)
   then raise exception 'Datos de cliente inválidos'; end if;
 end if;
 insert into public.usuarios(id,nombre,apellido,email,direccion,telefono,es_administrador,domicilio_busqueda,referencias)
 values(new.id,nombre_ing,apellido_ing,new.email,dir,tel,false,busqueda,refs);
 return new;
end $$;
revoke all on function public.crear_perfil_usuario() from public,anon,authenticated;
commit;
