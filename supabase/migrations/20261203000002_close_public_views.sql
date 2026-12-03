-- Cierra la fuga documentada en 20260903000000: public_pets devolvía el censo
-- entero y public_profiles todos los perfiles con su friend_code, a anon.
-- Aplicar SOLO cuando la app publicada ya use get_public_pet y
-- find_profile_by_friend_code.

-- public_pets: nadie la lee ya. Se deja la vista, sin permisos.
revoke select on public.public_pets from anon, authenticated;

-- public_profiles: solo uno mismo, las personas con las que hay relación de
-- amistad (pendiente o aceptada, en cualquier sentido) y las que uno ha bloqueado.
create or replace view public.public_profiles
  with (security_invoker = false)
  as
  select pr.id, pr.display_name, pr.photo_url, pr.friend_code
  from public.profiles pr
  where auth.uid() is not null
    and (
      pr.id = auth.uid()
      or exists (select 1 from public.friendships f
                 where (f.requester_id = auth.uid() and f.addressee_id = pr.id)
                    or (f.addressee_id = auth.uid() and f.requester_id = pr.id))
      or exists (select 1 from public.user_blocks b
                 where b.blocker_id = auth.uid() and b.blocked_id = pr.id)
    );
revoke select on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;
