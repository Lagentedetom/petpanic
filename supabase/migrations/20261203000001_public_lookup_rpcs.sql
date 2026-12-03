-- Sustitutos de las vistas abiertas (aplicado el 03-12-2026, antes de cerrarlas).

-- Ficha pública de una mascota (página del QR). Devuelve esa ficha y solo esa,
-- sin owner_id, con el nombre visible del dueño. contact_info solo si está perdida.
create or replace function public.get_public_pet(p_pet_id uuid)
returns table (
  id uuid, name text, species public.pet_species, breed text, color text,
  traits text, photo_url text, is_lost boolean, contact_info text, owner_name text
)
language sql stable security definer set search_path = public, pg_temp
as $$
  select p.id, p.name, p.species, p.breed, p.color, p.traits, p.photo_url, p.is_lost,
         case when p.is_lost then p.contact_info else null end,
         pr.display_name
  from public.pets p
  left join public.profiles pr on pr.id = p.owner_id
  where p.id = p_pet_id;
$$;
revoke execute on function public.get_public_pet(uuid) from public;
grant execute on function public.get_public_pet(uuid) to anon, authenticated;

-- Buscar a una persona por su código de amigo exacto. Solo con sesión iniciada.
create or replace function public.find_profile_by_friend_code(p_code text)
returns table (id uuid, display_name text, photo_url text, friend_code text)
language sql stable security definer set search_path = public, pg_temp
as $$
  select pr.id, pr.display_name, pr.photo_url, pr.friend_code
  from public.profiles pr
  where auth.uid() is not null
    and pr.friend_code = upper(trim(p_code))
    and pr.id <> auth.uid()
  limit 1;
$$;
revoke execute on function public.find_profile_by_friend_code(text) from public, anon;
grant execute on function public.find_profile_by_friend_code(text) to authenticated;
