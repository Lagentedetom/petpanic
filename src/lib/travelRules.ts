// Normas para viajar con la mascota y lista de comprobación del viaje.
//
// Fuente: Your Europe (Comisión Europea), «Viajar con animales de compañía»,
// revisada el 03-11-2026, y GOV.UK para Gran Bretaña. Se supone que el dueño
// vive en la UE y sale de un país de la UE (la app es española).
//
// ⚠️ Esto cambia. Cada texto de la app remite a la fuente oficial y lleva la
// fecha de revisión: si se toca una norma, actualizar REVIEWED_AT.

import type { Pet, PetHealth } from '../types';

export const REVIEWED_AT = '2026-11-03';

export const OFFICIAL_SOURCES = {
  eu: 'https://europa.eu/youreurope/citizens/travel/carry/animal-plant/index_es.htm',
  gb: 'https://www.gov.uk/bring-pet-to-great-britain',
} as const;

/** Destinos que cubre la lista. Fuera de aquí solo se da el enlace oficial. */
export const EU_COUNTRIES = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
] as const;
// Países fuera de la UE que aceptan el pasaporte europeo para entrar.
const EU_PASSPORT_PARTNERS = ['NO', 'CH', 'IS', 'LI', 'AD', 'MC', 'SM', 'VA'] as const;
export const DESTINATIONS = [...EU_COUNTRIES, ...EU_PASSPORT_PARTNERS, 'GB'] as const;
export type Destination = (typeof DESTINATIONS)[number];

// Perros: tratamiento contra la tenia (Echinococcus) entre 24 y 120 horas antes
// de llegar, apuntado en el pasaporte.
const TAPEWORM_COUNTRIES: readonly string[] = ['FI', 'IE', 'MT', 'NO', 'GB'];

/** Idioma de la ficha para el veterinario según el país (el más hablado). */
export const SHEET_LANGUAGE_BY_COUNTRY: Record<string, SheetLanguage> = {
  FR: 'fr', BE: 'fr', LU: 'fr', MC: 'fr', CH: 'de', DE: 'de', AT: 'de', LI: 'de',
  IT: 'it', SM: 'it', VA: 'it', PT: 'pt', NL: 'nl', ES: 'es', AD: 'ca',
  GB: 'en', IE: 'en', MT: 'en',
};
export const SHEET_LANGUAGES = ['es', 'ca', 'eu', 'gl', 'en', 'fr', 'it', 'pt', 'de', 'nl'] as const;
export type SheetLanguage = (typeof SHEET_LANGUAGES)[number];

export function sheetLanguageFor(country: string): SheetLanguage {
  return SHEET_LANGUAGE_BY_COUNTRY[country] ?? 'en';
}

export type CheckStatus = 'ok' | 'todo' | 'warn' | 'info';

export interface CheckItem {
  id: string;
  status: CheckStatus;
  /** Clave dentro de `travel:check.*`; `params` va a la interpolación. */
  key: string;
  params?: Record<string, string | number>;
}

export interface TripInput {
  destination: Destination;
  /** Día de llegada al país, 'YYYY-MM-DD'. */
  arrival: string;
  /** Día de vuelta, 'YYYY-MM-DD'. Opcional. */
  back?: string;
}

const DAY = 86_400_000;

function parseDay(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(`${value}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY);
}

/** 'YYYY-MM-DD' en hora local (toISOString daría el día UTC). */
export function toDay(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Lista de comprobación para un viaje. Con lo que no se sabe (por ejemplo, si
 * la última vacuna de la rabia fue la primera o un recuerdo) se avisa en
 * condicional en vez de dar el viaje por bueno o por malo.
 */
export function buildChecklist(pet: Pet, health: PetHealth | null, trip: TripInput): CheckItem[] {
  const items: CheckItem[] = [];
  const arrival = parseDay(trip.arrival);
  const back = parseDay(trip.back) ?? arrival;

  if (pet.species === 'otro') {
    items.push({ id: 'species', status: 'info', key: 'otherSpecies' });
    return items;
  }

  if (trip.destination === 'GB') items.push({ id: 'gb', status: 'info', key: 'gbRoute' });

  // Microchip: antes que la vacuna de la rabia, o la vacuna no vale.
  items.push(health?.microchip?.trim()
    ? { id: 'chip', status: 'ok', key: 'chipOk', params: { chip: health.microchip.trim() } }
    : { id: 'chip', status: 'todo', key: 'chipMissing' });

  items.push(health?.passport_number?.trim()
    ? { id: 'passport', status: 'ok', key: 'passportOk' }
    : { id: 'passport', status: 'todo', key: 'passportMissing' });

  const born = parseDay(health?.birth_date);
  if (born && arrival) {
    const weeks = Math.floor((arrival.getTime() - born.getTime()) / (7 * DAY));
    // 12 semanas para la primera vacuna + 21 días de espera ≈ 15 semanas.
    if (weeks < 15) items.push({ id: 'age', status: 'warn', key: 'tooYoung', params: { weeks } });
  }

  const vaccinated = parseDay(health?.rabies_vaccinated_at);
  const validUntil = parseDay(health?.rabies_valid_until);
  if (!vaccinated) {
    items.push({ id: 'rabies', status: 'todo', key: 'rabiesMissing' });
  } else if (arrival && addDays(vaccinated, 21) > arrival) {
    items.push({ id: 'rabies', status: 'warn', key: 'rabiesTooRecent', params: { date: toDay(addDays(vaccinated, 21)) } });
  } else {
    items.push({ id: 'rabies', status: 'ok', key: 'rabiesOk' });
  }
  if (validUntil && back && validUntil < back) {
    items.push({ id: 'rabiesExpiry', status: 'warn', key: 'rabiesExpires', params: { date: toDay(validUntil) } });
  } else if (vaccinated && !validUntil) {
    items.push({ id: 'rabiesExpiry', status: 'todo', key: 'rabiesNoExpiry' });
  }

  if (pet.species === 'perro' && TAPEWORM_COUNTRIES.includes(trip.destination) && arrival) {
    items.push({
      id: 'tapeworm', status: 'todo', key: 'tapeworm',
      params: { from: toDay(addDays(arrival, -5)), to: toDay(addDays(arrival, -1)) },
    });
  }

  items.push({ id: 'sheet', status: 'info', key: 'bringSheet' });
  return items;
}
