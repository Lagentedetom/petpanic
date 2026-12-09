import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, HeartPulse, Languages, Plane, Siren, CheckCircle2, CircleDashed, AlertTriangle, Info, ExternalLink, Dog, Cat } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/cn';
import { usePetHealth, healthProgress } from '../lib/petHealth';
import { buildChecklist, DESTINATIONS, OFFICIAL_SOURCES, REVIEWED_AT, sheetLanguageFor, type CheckStatus, type Destination } from '../lib/travelRules';
import EmergencyVets from '../components/EmergencyVets';
import SocialLock from '../components/SocialLock';
import { useSubscription } from '../hooks/useSubscription';

const STATUS_ICON: Record<CheckStatus, { icon: typeof Info; className: string }> = {
  ok: { icon: CheckCircle2, className: 'text-green-600' },
  todo: { icon: CircleDashed, className: 'text-orange-600' },
  warn: { icon: AlertTriangle, className: 'text-red-600' },
  info: { icon: Info, className: 'text-sky-600' },
};

function formatDay(day: string, lang: string) {
  return new Date(`${day}T12:00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function TravelPage() {
  const { t, i18n } = useTranslation('travel');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { pets, petsLoaded } = useApp();
  const { hasActiveSocial } = useSubscription();
  const lang = i18n.resolvedLanguage ?? i18n.language;

  const pet = pets.find(p => p.id === params.get('pet')) ?? pets[0];
  const { health } = usePetHealth(pet?.id);
  const progress = healthProgress(health);

  const [destination, setDestination] = useState<Destination | ''>((params.get('to') as Destination) || '');
  const [arrival, setArrival] = useState('');
  const [back, setBack] = useState('');

  const countryNames = useMemo(() => {
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    return [...DESTINATIONS]
      .map(code => ({ code, name: names.of(code) ?? code }))
      .sort((a, b) => a.name.localeCompare(b.name, lang));
  }, [lang]);

  const checklist = pet && destination && arrival
    ? buildChecklist(pet, health, { destination, arrival, back: back || undefined })
    : null;

  const sheetLang = destination ? sheetLanguageFor(destination) : 'en';

  const selectPet = (id: string) => {
    const next = new URLSearchParams(params);
    next.set('pet', id);
    setParams(next, { replace: true });
  };

  const input = 'w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-600';
  const label = 'block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5';

  return (
    <motion.div key="travel" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} aria-label={t('common:actions.back')} className="p-3 bg-white rounded-full shadow-sm border border-stone-200"><ChevronLeft className="w-6 h-6" /></button>
        <div>
          <h2 className="text-2xl font-bold">{t('title')}</h2>
          <p className="text-sm text-stone-500">{t('subtitle')}</p>
        </div>
      </div>

      {!pet && !petsLoaded ? null : !pet ? (
        <div className="bg-white border-2 border-dashed border-stone-200 rounded-3xl p-10 text-center space-y-4">
          <p className="text-stone-500">{t('noPets')}</p>
          <button onClick={() => navigate('/pets/register')} className="text-orange-700 font-bold">{t('pets:dashboard.registerNow')}</button>
        </div>
      ) : (
        <>
          {pets.length > 1 && (
            <div className="space-y-2">
              <p className={label}>{t('pickPet')}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {pets.map(p => (
                  <button key={p.id} onClick={() => selectPet(p.id)} aria-pressed={p.id === pet.id}
                    className={cn('flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-bold whitespace-nowrap', p.id === pet.id ? 'bg-stone-900 text-white border-stone-900' : 'bg-white border-stone-200 text-stone-600')}>
                    {p.species === 'gato' ? <Cat className="w-4 h-4" aria-hidden="true" /> : <Dog className="w-4 h-4" aria-hidden="true" />} {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Historial */}
          <button onClick={() => navigate(`/viajes/${pet.id}/salud`)} className="w-full bg-white p-5 rounded-3xl border border-stone-200 shadow-sm flex items-center gap-4 text-left hover:border-stone-300 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center flex-shrink-0"><HeartPulse className="w-6 h-6 text-rose-600" aria-hidden="true" /></div>
            <div className="flex-1 min-w-0">
              <p className="font-bold">{t('health.title')}</p>
              <p className="text-sm text-stone-500">{t('health.complete', progress)}</p>
              <div className="mt-2 h-1.5 bg-stone-100 rounded-full overflow-hidden" aria-hidden="true">
                <div className="h-full bg-rose-500 rounded-full" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-stone-300" aria-hidden="true" />
          </button>

          {/* Preparar el viaje (Social) */}
          {!hasActiveSocial ? (
            <SocialLock icon={Plane} title={t('trip.title')} body={t('lock.tripBody')} />
          ) : (
          <section className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 space-y-5" aria-labelledby="trip-title">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center flex-shrink-0"><Plane className="w-5 h-5 text-sky-600" aria-hidden="true" /></div>
              <div>
                <h3 id="trip-title" className="font-bold text-lg">{t('trip.title')}</h3>
                <p className="text-sm text-stone-500">{t('trip.assumption')}</p>
              </div>
            </div>

            <div>
              <label htmlFor="trip-dest" className={label}>{t('trip.destination')}</label>
              <select id="trip-dest" value={destination} onChange={e => setDestination(e.target.value as Destination)} className={input}>
                <option value="">—</option>
                {countryNames.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="trip-arrival" className={label}>{t('trip.arrival')}</label>
                <input id="trip-arrival" type="date" value={arrival} onChange={e => setArrival(e.target.value)} className={input} />
              </div>
              <div>
                <label htmlFor="trip-back" className={label}>{t('trip.back')}</label>
                <input id="trip-back" type="date" value={back} min={arrival || undefined} onChange={e => setBack(e.target.value)} className={input} />
              </div>
            </div>

            {!checklist ? (
              <p className="text-sm text-stone-500">{t('trip.pickDestination')}</p>
            ) : (
              <div className="space-y-3">
                <h4 className="font-bold">{t('trip.checklistTitle', { name: pet.name })}</h4>
                <ul className="space-y-2">
                  {checklist.map(item => {
                    const { icon: Icon, className } = STATUS_ICON[item.status];
                    const values = Object.fromEntries(Object.entries(item.params ?? {}).map(([k, v]) =>
                      [k, typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? formatDay(v, lang) : v]));
                    return (
                      <li key={item.id} className="flex gap-3 text-sm">
                        <Icon className={cn('w-5 h-5 flex-shrink-0 mt-0.5', className)} aria-hidden="true" />
                        <span>{t(`check.${item.key}`, values)}</span>
                      </li>
                    );
                  })}
                </ul>
                <div className="text-xs text-stone-500 space-y-1 pt-2 border-t border-stone-100">
                  <p>{t('trip.source', { date: formatDay(REVIEWED_AT, lang) })}</p>
                  <a href={OFFICIAL_SOURCES.eu} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-orange-700"><ExternalLink className="w-3 h-3" aria-hidden="true" /> {t('trip.sourceLink')}</a>
                  {destination === 'GB' && (
                    <a href={OFFICIAL_SOURCES.gb} target="_blank" rel="noopener noreferrer" className="ml-4 inline-flex items-center gap-1 font-bold text-orange-700"><ExternalLink className="w-3 h-3" aria-hidden="true" /> {t('trip.sourceLinkGb')}</a>
                  )}
                </div>
              </div>
            )}
          </section>
          )}

          {/* Ficha para el veterinario */}
          <button onClick={() => navigate(`/viajes/${pet.id}/ficha?lang=${sheetLang}`)} className="w-full bg-white p-5 rounded-3xl border border-stone-200 shadow-sm flex items-center gap-4 text-left hover:border-stone-300 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-violet-50 flex items-center justify-center flex-shrink-0"><Languages className="w-6 h-6 text-violet-600" aria-hidden="true" /></div>
            <div className="flex-1 min-w-0">
              <p className="font-bold">{t('sheet.title')}</p>
              <p className="text-sm text-stone-500">{t('sheet.hint')}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-stone-300" aria-hidden="true" />
          </button>

          {hasActiveSocial
            ? <EmergencyVets country={destination || undefined} localLang={sheetLang} />
            : <SocialLock icon={Siren} title={t('vets.title')} body={t('lock.vetsBody')} />}
        </>
      )}
    </motion.div>
  );
}
