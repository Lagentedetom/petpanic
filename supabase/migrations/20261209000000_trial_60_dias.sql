-- ============================================================================
-- PetPanic — La prueba de Social pasa de 30 a 60 días (decisión de Nico, 09-12-2026)
--
-- Precio nuevo: 2,99 €/mes o 24,99 €/año. Al darte de alta tienes 2 meses de
-- Social gratis, sin tarjeta; al acabar, pagas o lo pierdes (buscar sigue gratis).
--
-- 1. Altas nuevas: trial_ends_at = now() + 60 días.
-- 2. Quien está ahora en la prueba y aún no le ha vencido: se le alarga hasta
--    60 días desde que se dio de alta. A quien ya le venció no se le toca.
-- ============================================================================

begin;

alter table public.profiles
  alter column trial_ends_at set default (now() + interval '60 days');

create or replace function public.set_default_subscription()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.subscription_tier is null then
    new.subscription_tier := 'social';
  end if;
  if new.subscription_status is null then
    new.subscription_status := 'trialing';
  end if;
  if new.trial_ends_at is null then
    new.trial_ends_at := now() + interval '60 days';
  end if;
  return new;
end;
$$;

update public.profiles
   set trial_ends_at = created_at + interval '60 days'
 where subscription_status = 'trialing'
   and trial_ends_at > now()
   and created_at + interval '60 days' > trial_ends_at;

commit;
