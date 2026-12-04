-- Viajes: historial de salud de cada mascota.
--
-- Una fila por mascota. Solo la ve y la toca su dueño: a diferencia de `pets`
-- (que es pública para el QR del collar), esto son datos de salud y no salen
-- nunca por las vistas `public_*`.
--
-- Lo usan la ficha para el veterinario (se traduce al idioma del país) y la
-- lista de comprobación del viaje (microchip, rabia, pasaporte).

create table if not exists public.pet_health (
  pet_id uuid primary key references public.pets(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  birth_date date,
  sex text check (sex in ('male', 'female')),
  sterilized boolean,
  weight_kg numeric(5, 2) check (weight_kg > 0 and weight_kg < 200),
  microchip text not null default '',
  passport_number text not null default '',
  rabies_vaccinated_at date,
  rabies_valid_until date,
  other_vaccines text not null default '',
  allergies text not null default '',
  conditions text not null default '',
  medications text not null default '',
  surgeries text not null default '',
  diet text not null default '',
  vet_name text not null default '',
  vet_phone text not null default '',
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_pet_health_owner on public.pet_health(owner_id);

alter table public.pet_health enable row level security;

-- El dueño de la ficha tiene que ser también el dueño de la mascota: sin esta
-- comprobación, alguien podría colgar una ficha de salud a una mascota ajena.
create policy "pet_health_select" on public.pet_health
  for select using (auth.uid() = owner_id);

create policy "pet_health_insert" on public.pet_health
  for insert with check (
    auth.uid() = owner_id
    and exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  );

create policy "pet_health_update" on public.pet_health
  for update using (auth.uid() = owner_id)
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  );

create policy "pet_health_delete" on public.pet_health
  for delete using (auth.uid() = owner_id);

revoke all on public.pet_health from anon;
grant select, insert, update, delete on public.pet_health to authenticated;
