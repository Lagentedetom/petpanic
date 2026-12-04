// Veterinarios cerca de un punto, sacados de OpenStreetMap (Nominatim y, si no, Overpass).
//
// Gratis y sin clave, pero los datos los mantiene la comunidad: el horario o el
// «urgencias 24 h» pueden estar desfasados. La pantalla lo dice y siempre da el
// botón de llamar antes de ir, más una búsqueda en Google Maps de respaldo.

import { calculateDistance } from '../utils';

export interface VetPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceKm: number;
  phone?: string;
  address?: string;
  openingHours?: string;
  /** OSM dice que atiende urgencias o abre 24/7. */
  emergency: boolean;
}

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

// Nominatim solo encuentra los veterinarios si se le pregunta con la palabra
// del idioma del país («vétérinaire» en París; «veterinary» ahí no da nada).
// Probado el 03-11-2026 en Dublín, Berlín, Roma, Lisboa, Ámsterdam y Barcelona.
const VET_WORD: Record<string, string> = {
  es: 'veterinario', ca: 'veterinari', en: 'veterinary', fr: 'vétérinaire',
  it: 'veterinario', pt: 'veterinário', de: 'Tierarzt', nl: 'dierenarts',
};

type Tags = Record<string, string>;

function toPlace(id: string, name: string, pLat: number, pLng: number, tags: Tags, from: { lat: number; lng: number }, address?: string): VetPlace {
  const hours = tags.opening_hours;
  return {
    id, name, lat: pLat, lng: pLng,
    distanceKm: calculateDistance(from.lat, from.lng, pLat, pLng),
    phone: tags.phone ?? tags['contact:phone'],
    address,
    openingHours: hours,
    emergency: tags.emergency === 'yes' || /24\/7/.test(hours ?? ''),
  };
}

async function searchNominatim(word: string, lang: string, lat: number, lng: number, radiusKm: number, signal?: AbortSignal) {
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));
  const params = new URLSearchParams({
    q: word, format: 'jsonv2', bounded: '1', limit: '40', extratags: '1', addressdetails: '1',
    // Direcciones como las escriben allí (si no, sale «Lion» en vez de «Lyon»).
    'accept-language': lang,
    viewbox: `${lng - dLng},${lat + dLat},${lng + dLng},${lat - dLat}`,
  });
  const res = await fetch(`${NOMINATIM_URL}?${params}`, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`nominatim ${res.status}`);
  const hits = await res.json() as Array<{ osm_type: string; osm_id: number; lat: string; lon: string; name: string; type: string; extratags?: Tags; address?: Tags }>;
  return hits
    .filter(h => h.type === 'veterinary')
    .map(h => {
      const a = h.address ?? {};
      const street = [a.road, a.house_number].filter(Boolean).join(' ');
      const town = a.city ?? a.town ?? a.village;
      return toPlace(`${h.osm_type}/${h.osm_id}`, h.name, Number(h.lat), Number(h.lon), h.extratags ?? {}, { lat, lng }, [street, town].filter(Boolean).join(', ') || undefined);
    });
}

// Último recurso: Overpass encuentra más, pero el servidor público tarda a veces
// más de 30 s o responde con un límite de uso. Por eso no va primero.
async function searchOverpass(lat: number, lng: number, radiusKm: number, signal?: AbortSignal) {
  const query = `[out:json][timeout:15];nwr["amenity"="veterinary"](around:${Math.round(radiusKm * 1000)},${lat},${lng});out center tags 80;`;
  const res = await fetch(OVERPASS_URL, { method: 'POST', body: new URLSearchParams({ data: query }), signal });
  if (!res.ok) throw new Error(`overpass ${res.status}`);
  const json = await res.json() as { elements: Array<{ id: number; type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Tags }> };
  return json.elements.flatMap(el => {
    const pLat = el.lat ?? el.center?.lat;
    const pLng = el.lon ?? el.center?.lon;
    if (pLat == null || pLng == null) return [];
    const tags = el.tags ?? {};
    const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
    return [toPlace(`${el.type}/${el.id}`, tags.name ?? tags.operator ?? '', pLat, pLng, tags, { lat, lng }, [street, tags['addr:city']].filter(Boolean).join(', ') || undefined)];
  });
}

/**
 * Veterinarios cerca de un punto. `localLang` es el idioma del país (el de la
 * ficha), que es el que entiende Nominatim.
 */
export async function findVets(lat: number, lng: number, localLang: string, radiusKm = 15, signal?: AbortSignal): Promise<VetPlace[]> {
  const words = [...new Set([VET_WORD[localLang] ?? VET_WORD.en, VET_WORD.en])];
  let found: VetPlace[] = [];
  for (const word of words) {
    found = await searchNominatim(word, localLang, lat, lng, radiusKm, signal).catch(err => {
      if ((err as Error).name === 'AbortError') throw err;
      return [];
    });
    if (found.length) break;
  }
  if (!found.length) {
    // Sin AbortSignal.any: no existe en los WebView de iOS anteriores a la 17.4.
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20_000);
    signal?.addEventListener('abort', () => ctrl.abort(), { once: true });
    try {
      found = await searchOverpass(lat, lng, radiusKm, ctrl.signal);
    } finally {
      clearTimeout(timer);
    }
  }
  return found
    .filter(v => v.distanceKm <= radiusKm)
    // Primero las urgencias, luego por cercanía.
    .sort((a, b) => Number(b.emergency) - Number(a.emergency) || a.distanceKm - b.distanceKm);
}

/** Coordenadas de una ciudad o dirección escrita a mano (para preparar el viaje antes de ir). */
export async function geocode(place: string, country?: string, signal?: AbortSignal): Promise<{ lat: number; lng: number; label: string } | null> {
  const params = new URLSearchParams({ q: place, format: 'json', limit: '1' });
  if (country) params.set('countrycodes', country.toLowerCase());
  const res = await fetch(`${NOMINATIM_URL}?${params}`, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) return null;
  const [hit] = await res.json() as Array<{ lat: string; lon: string; display_name: string }>;
  return hit ? { lat: Number(hit.lat), lng: Number(hit.lon), label: hit.display_name } : null;
}

// Búsqueda de respaldo en el idioma del país: «urgencias veterinarias 24 h».
const EMERGENCY_QUERY: Record<string, string> = {
  es: 'urgencias veterinarias 24 horas', ca: 'urgències veterinàries 24 hores',
  en: 'emergency vet 24 hours', fr: 'urgence vétérinaire 24h/24', it: 'pronto soccorso veterinario 24 ore',
  pt: 'urgência veterinária 24 horas', de: 'Tierarzt Notdienst 24 Stunden', nl: 'dierenarts spoed 24 uur',
};

export function mapsSearchUrl(lat: number, lng: number, lang: string) {
  const q = encodeURIComponent(EMERGENCY_QUERY[lang] ?? EMERGENCY_QUERY.en);
  return `https://www.google.com/maps/search/${q}/@${lat},${lng},13z`;
}

export function directionsUrl(v: VetPlace) {
  return `https://www.google.com/maps/dir/?api=1&destination=${v.lat},${v.lng}`;
}
