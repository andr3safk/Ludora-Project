-- LP-22: crea el perfil de Ludora cuando Supabase Auth registra un usuario.
--
-- El username llega en `raw_user_meta_data.username` desde `signUp`. Si falta,
-- queda NULL y el INSERT falla porque `public.profiles.username` es NOT NULL.
-- Si no cumple el CHECK de formato o choca con el UNIQUE, el INSERT también
-- falla. En los tres casos el error revierte el alta completa en `auth.users`,
-- de modo que no quedan usuarios sin perfil. La aplicación trata ese fallo como
-- un error controlado y lo muestra como nombre de usuario no disponible.
--
-- La función se ejecuta como su propietario (`security definer`) para poder
-- insertar en `public.profiles` desde el trigger de `auth.users`. El
-- `search_path` vacío obliga a usar nombres totalmente calificados.

drop trigger if exists on_auth_user_created on auth.users;

drop function if exists public.handle_new_user();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    lower(new.raw_user_meta_data ->> 'username')
  );

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- Solo el trigger debe ejecutar esta función. Sin EXECUTE para los roles de
-- API, aunque cualquier usuario autenticado pudiera intentar invocarla.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
