import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Siren, Phone, Navigation, Search, LocateFixed, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/cn';
import { findVets, geocode, mapsSearchUrl, directionsUrl, type VetPlace } from '../lib/emergencyVets';
import { formatDistance } from '../utils';

const RADIUS_KM = 15;

interface Props {
  /** País de destino (ISO), para centrar la búsqueda por ciudad. */
  country?: string;
  /** Idioma del país, para la búsqueda de respaldo en Google Maps. */
  localLang: string;
}

export default function EmergencyVets({ country, localLang }: Props) {
  const { t } = useTranslation('travel');
  const { location } = useApp();
  const [mode, setMode] = useState<'near' | 'place'>('near');
  const [place, setPlace] = useState('');
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [vets, setVets] = useState<VetPlace[] | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const abortRef = useRef<AbortController | null>(null);

  const search = async (point: { lat: number; lng: number }) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setCenter(point);
    setStatus('loading');
    try {
      setVets(await findVets(point.lat, point.lng, localLang, RADIUS_KM, ctrl.signal));
      setStatus('idle');
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      console.error('vets', err);
      setStatus('error');
    }
  };

  // «Cerca de mí»: busca en cuanto hay ubicación.
  useEffect(() => {
    if (mode === 'near' && location) void search(location);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, location?.lat, location?.lng]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const searchPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!place.trim()) return;
    setStatus('loading');
    const hit = await geocode(place.trim(), country).catch(() => null);
    if (!hit) { setStatus('error'); setVets(null); return; }
    await search(hit);
  };

  const pill = 'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-colors';

  return (
    <section className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 space-y-4" aria-labelledby="vets-title">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0"><Siren className="w-5 h-5 text-red-600" aria-hidden="true" /></div>
        <div>
          <h3 id="vets-title" className="font-bold text-lg">{t('vets.title')}</h3>
          <p className="text-sm text-stone-500">{t('vets.hint')}</p>
        </div>
      </div>

      <div className="flex gap-2 bg-stone-100 p-1 rounded-2xl" role="tablist">
        <button role="tab" aria-selected={mode === 'near'} onClick={() => setMode('near')} className={cn(pill, mode === 'near' ? 'bg-white shadow-sm text-stone-900' : 'text-stone-500')}>
          <LocateFixed className="w-4 h-4" aria-hidden="true" /> {t('vets.nearMe')}
        </button>
        <button role="tab" aria-selected={mode === 'place'} onClick={() => setMode('place')} className={cn(pill, mode === 'place' ? 'bg-white shadow-sm text-stone-900' : 'text-stone-500')}>
          <Search className="w-4 h-4" aria-hidden="true" /> {t('vets.somewhere')}
        </button>
      </div>

      {mode === 'place' && (
        <form onSubmit={searchPlace} className="flex gap-2">
          <label className="sr-only" htmlFor="vet-place">{t('vets.placePh')}</label>
          <input id="vet-place" value={place} onChange={e => setPlace(e.target.value)} placeholder={t('vets.placePh')}
            className="flex-1 min-w-0 bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-600" />
          <button type="submit" className="bg-stone-900 text-white font-bold px-4 rounded-xl">{t('vets.search')}</button>
        </form>
      )}

      {mode === 'near' && !location && <p className="text-sm text-stone-500">{t('vets.noLocation')}</p>}
      {status === 'loading' && <p className="text-sm text-stone-500" role="status">{t('vets.searching')}</p>}
      {status === 'error' && <p className="text-sm text-red-600" role="alert">{t('vets.error')}</p>}
      {status === 'idle' && vets && vets.length === 0 && <p className="text-sm text-stone-500">{t('vets.none', { km: RADIUS_KM })}</p>}

      {status === 'idle' && vets && vets.length > 0 && (
        <ul className="space-y-3">
          {vets.slice(0, 8).map(v => (
            <li key={v.id} className={cn('rounded-2xl border p-4 space-y-2', v.emergency ? 'border-red-200 bg-red-50/60' : 'border-stone-200')}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold truncate">{v.name || t('vets.unnamed')}</p>
                  <p className="text-xs text-stone-500">{formatDistance(v.distanceKm)}{v.address ? ` · ${v.address}` : ''}</p>
                  {v.openingHours && <p className="text-xs text-stone-400 truncate">{v.openingHours}</p>}
                </div>
                {v.emergency && <span className="flex-shrink-0 text-[11px] font-bold uppercase tracking-wide bg-red-600 text-white px-2 py-1 rounded-full">{t('vets.emergency')}</span>}
              </div>
              <div className="flex gap-2">
                {v.phone && (
                  <a href={`tel:${v.phone.split(';')[0].replace(/\s/g, '')}`} className="flex-1 flex items-center justify-center gap-2 bg-stone-900 text-white text-sm font-bold py-2.5 rounded-xl">
                    <Phone className="w-4 h-4" aria-hidden="true" /> {t('vets.call')}
                  </a>
                )}
                <a href={directionsUrl(v)} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 bg-stone-100 text-stone-800 text-sm font-bold py-2.5 rounded-xl">
                  <Navigation className="w-4 h-4" aria-hidden="true" /> {t('vets.directions')}
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}

      {center && (
        <a href={mapsSearchUrl(center.lat, center.lng, localLang)} target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 text-sm font-bold text-orange-700 py-2">
          <ExternalLink className="w-4 h-4" aria-hidden="true" /> {t('vets.mapsFallback')}
        </a>
      )}
      <p className="text-xs text-stone-400">{t('vets.disclaimer')}</p>
    </section>
  );
}
