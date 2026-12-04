// Historial de salud de una mascota (tabla `pet_health`): leer y guardar.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { PetHealth } from '../types';

export function emptyHealth(petId: string, ownerId: string): PetHealth {
  return {
    pet_id: petId, owner_id: ownerId, birth_date: null, sex: null, sterilized: null,
    weight_kg: null, microchip: '', passport_number: '', rabies_vaccinated_at: null,
    rabies_valid_until: null, other_vaccines: '', allergies: '', conditions: '',
    medications: '', surgeries: '', diet: '', vet_name: '', vet_phone: '', notes: '',
  };
}

/** Lo mínimo para viajar y para que la ficha sirva: se enseña como «X de 6». */
export function healthProgress(h: PetHealth | null) {
  const checks = [
    !!h?.birth_date, !!h?.weight_kg, !!h?.microchip.trim(), !!h?.passport_number.trim(),
    !!h?.rabies_vaccinated_at, !!h?.vet_phone.trim(),
  ];
  return { done: checks.filter(Boolean).length, total: checks.length };
}

export function usePetHealth(petId: string | undefined) {
  const [health, setHealth] = useState<PetHealth | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!petId) { setHealth(null); setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase.from('pet_health').select('*').eq('pet_id', petId).maybeSingle();
    if (error) console.error('pet_health load', error);
    setHealth((data as PetHealth | null) ?? null);
    setLoading(false);
  }, [petId]);

  useEffect(() => { void load(); }, [load]);

  const save = useCallback(async (next: PetHealth) => {
    const { updated_at: _ignored, ...row } = next;
    const { data, error } = await supabase
      .from('pet_health')
      .upsert({ ...row, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (error) throw error;
    setHealth(data as PetHealth);
    return data as PetHealth;
  }, []);

  return { health, loading, save, reload: load };
}
