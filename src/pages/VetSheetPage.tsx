import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { ChevronLeft, Printer, Maximize2, Minimize2, Languages, Dog, Cat } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/cn';
import { usePetHealth } from '../lib/petHealth';
import { SHEET_LABELS } from '../lib/vetSheetLabels';
import { SHEET_LANGUAGES, type SheetLanguage } from '../lib/travelRules';
import { useSubscription } from '../hooks/useSubscription';
import SocialLock from '../components/SocialLock';

type FreeField = 'breed' | 'color' | 'traits' | 'other_vaccines' | 'allergies' | 'conditions' | 'medications' | 'surgeries' | 'diet' | 'notes';

interface Translation {
  target_lang: SheetLanguage;
  fields: Record<FreeField, string>;
  symptoms: string;
  symptoms_back: string;
  /** Huella del texto original: si el dueño cambia algo, la traducción caduca. */
  source: string;
  /** Los síntomas tal como los escribió el dueño, para volver a mostrarlos. */
  symptoms_source: string;
}

const cacheKey = (petId: string, lang: string) => `pp_vetsheet_${petId}_${lang}`;

function readCache(petId: string, lang: string): Translation | null {
  try { return JSON.parse(localStorage.getItem(cacheKey(petId, lang)) ?? 'null'); } catch { return null; }
}

function ageText(birth: string | null, years: string, months: string) {
  if (!birth) return null;
  const b = new Date(`${birth}T12:00:00`);
  const now = new Date();
  let m = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth();
  if (now.getDate() < b.getDate()) m -= 1;
  if (m < 0) return null;
  return m >= 24 ? `${Math.floor(m / 12)} ${years}` : `${m} ${months}`;
}

export default function VetSheetPage() {
  const { t, i18n } = useTranslation('travel');
  const navigate = useNavigate();
  const { petId } = useParams();
  const [params, setParams] = useSearchParams();
  const { pets } = useApp();
  const pet = pets.find(p => p.id === petId);
  const { health } = usePetHealth(pet?.id);

  const appLang = (i18n.resolvedLanguage ?? i18n.language) as SheetLanguage;
  const requested = params.get('lang') as SheetLanguage | null;
  const { hasActiveSocial } = useSubscription();
  // Without Social the sheet is only available in the app's own language.
  const fallbackLang: SheetLanguage = hasActiveSocial ? 'en' : (SHEET_LANGUAGES.includes(appLang) ? appLang : 'es');
  const lang: SheetLanguage = requested && SHEET_LANGUAGES.includes(requested) ? requested : fallbackLang;
  const L = SHEET_LABELS[lang];

  const [symptoms, setSymptoms] = useState('');
  const [translation, setTranslation] = useState<Translation | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'social_required' | 'error'>('idle');
  const [presenting, setPresenting] = useState(false);

  const source: Record<FreeField, string> = {
    breed: pet?.breed ?? '', color: pet?.color ?? '', traits: pet?.traits ?? '',
    other_vaccines: health?.other_vaccines ?? '', allergies: health?.allergies ?? '',
    conditions: health?.conditions ?? '', medications: health?.medications ?? '',
    surgeries: health?.surgeries ?? '', diet: health?.diet ?? '', notes: health?.notes ?? '',
  };
  const fingerprint = JSON.stringify([source, symptoms.trim()]);
  const sameLanguage = lang === appLang;
  const locked = !hasActiveSocial && !sameLanguage;

  // Al cambiar de idioma, recupera la última traducción guardada en el móvil.
  useEffect(() => {
    if (!pet) return;
    const cached = readCache(pet.id, lang);
    setTranslation(cached);
    if (cached) setSymptoms(cached.symptoms_source ?? '');
    setStatus('idle');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pet?.id, lang]);

  if (!pet) return <p className="text-stone-500">{t('noPets')}</p>;

  const fresh = translation && translation.source === fingerprint;
  const value = (field: FreeField) => (!sameLanguage && fresh ? translation.fields[field] : source[field]).trim();
  const hasFreeText = Object.values(source).some(v => v.trim()) || !!symptoms.trim();

  const translate = async () => {
    setStatus('loading');
    const { data, error } = await supabase.functions.invoke('vet-sheet', {
      body: { pet_id: pet.id, target_lang: lang, source_lang: appLang, symptoms },
    });
    if (error) {
      const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
      setStatus(body?.error === 'social_required' ? 'social_required' : 'error');
      return;
    }
    const next: Translation = { ...data, source: fingerprint, symptoms_source: symptoms };
    setTranslation(next);
    try { localStorage.setItem(cacheKey(pet.id, lang), JSON.stringify(next)); } catch { /* sin espacio o modo privado */ }
    setStatus('idle');
  };

  const fmtDate = (d: string | null) => d ? new Date(`${d}T12:00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  const yesNo = (b: boolean | null) => b == null ? null : b ? L.yes : L.no;
  const sex = health?.sex === 'male' ? L.male : health?.sex === 'female' ? L.female : null;
  const age = ageText(health?.birth_date ?? null, L.years, L.months);

  const rows: Array<[string, string | null]> = [
    [L.breed, value('breed')], [L.color, value('color')], [L.sex, sex], [L.sterilized, yesNo(health?.sterilized ?? null)],
    [L.age, age && `${age} (${fmtDate(health?.birth_date ?? null)})`], [L.weight, health?.weight_kg ? `${health.weight_kg.toLocaleString(lang)} kg` : null],
    [L.microchip, health?.microchip || null], [L.passport, health?.passport_number || null],
    [L.rabies, health?.rabies_vaccinated_at ? `${fmtDate(health.rabies_vaccinated_at)}${health.rabies_valid_until ? ` · ${L.rabiesValid} ${fmtDate(health.rabies_valid_until)}` : ''}` : null],
  ];
  const blocks: Array<[string, string]> = [
    [L.allergies, value('allergies')], [L.conditions, value('conditions')], [L.medications, value('medications')],
    [L.surgeries, value('surgeries')], [L.otherVaccines, value('other_vaccines')], [L.diet, value('diet')],
    [L.traits, value('traits')], [L.notes, value('notes')],
  ];
  const nowText = !symptoms.trim() ? '' : sameLanguage ? symptoms.trim() : fresh ? translation.symptoms : '';
  const vet = [health?.vet_name, health?.vet_phone].filter(Boolean).join(' · ');
  const names = new Intl.DisplayNames([appLang], { type: 'language' });

  return (
    <motion.div key="vet-sheet" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 pb-10">
      {!presenting && (
        <div className="space-y-6 print:hidden">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} aria-label={t('common:actions.back')} className="p-3 bg-white rounded-full shadow-sm border border-stone-200"><ChevronLeft className="w-6 h-6" /></button>
            <div>
              <h2 className="text-2xl font-bold">{t('sheet.title')}</h2>
              <p className="text-sm text-stone-500">{pet.name}</p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 space-y-4">
            <div>
              <label htmlFor="sheet-lang" className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">{t('sheet.language')}</label>
              <select id="sheet-lang" value={lang} onChange={e => { const n = new URLSearchParams(params); n.set('lang', e.target.value); setParams(n, { replace: true }); }}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-600">
                {SHEET_LANGUAGES.map(code => { const n = names.of(code) ?? code; return <option key={code} value={code}>{n.charAt(0).toLocaleUpperCase(appLang) + n.slice(1)}</option>; })}
              </select>
            </div>
            {!locked && (<>
            <div>
              <label htmlFor="sheet-symptoms" className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">{t('sheet.symptoms')}</label>
              <textarea id="sheet-symptoms" rows={3} value={symptoms} maxLength={2000} placeholder={t('sheet.symptomsPh')} onChange={e => setSymptoms(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-600" />
            </div>
            {!sameLanguage && hasFreeText && (
              <button onClick={translate} disabled={status === 'loading'} className="w-full flex items-center justify-center gap-2 bg-orange-700 text-white font-bold py-3.5 rounded-2xl disabled:opacity-60">
                <Languages className="w-5 h-5" aria-hidden="true" /> {status === 'loading' ? t('sheet.translating') : t('sheet.translate')}
              </button>
            )}
            {status === 'social_required' && (
              <p className="text-sm text-stone-600" role="alert">{t('sheet.errors.social_required')} <button onClick={() => navigate('/plan')} className="font-bold text-orange-700">{t('sheet.seePlans')}</button></p>
            )}
            {status === 'error' && <p className="text-sm text-red-600" role="alert">{t('sheet.errors.generic')}</p>}
            {!sameLanguage && hasFreeText && !fresh && status !== 'loading' && <p className="text-sm text-stone-500">{t('sheet.untranslated')}</p>}
            {!sameLanguage && fresh && <p className="text-xs text-stone-500">{t('sheet.cached')}</p>}
            {!sameLanguage && fresh && translation.symptoms_back && (
              <div className="text-sm bg-stone-50 rounded-2xl p-4 border border-stone-100">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">{t('sheet.back')}</p>
                <p className="text-stone-700">{translation.symptoms_back}</p>
              </div>
            )}
            </>)}
            {!health && <p className="text-sm text-orange-700">{t('sheet.emptyHealth')}</p>}
          </div>
        </div>
      )}

      {/* La ficha: lo que se enseña al veterinario */}
      {locked ? (
        <SocialLock icon={Languages} title={t('lock.sheetTitle')} body={t('lock.sheetBody')} />
      ) : (
      <article lang={lang} className={cn('bg-white rounded-3xl border-2 border-stone-900 p-6 space-y-5', presenting && 'text-lg')} aria-label={L.title}>
        <header className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-stone-100 overflow-hidden flex-shrink-0">
            {pet.photo_url ? <img src={pet.photo_url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center">{pet.species === 'gato' ? <Cat className="w-10 h-10 text-stone-300" /> : <Dog className="w-10 h-10 text-stone-300" />}</div>}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-stone-500">{L.title}</p>
            <h3 className="text-3xl font-black truncate">{pet.name}</h3>
            <p className="text-stone-600">{L.species[pet.species]}</p>
          </div>
        </header>
        <p className="text-stone-700">{L.intro}</p>

        {nowText && (
          <section className="bg-red-50 border border-red-200 rounded-2xl p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-red-700 mb-1">{L.now}</h4>
            <p className="whitespace-pre-line">{nowText}</p>
          </section>
        )}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <div key={k}><dt className="text-xs font-bold uppercase tracking-wider text-stone-500">{k}</dt><dd className="font-medium break-words">{v}</dd></div>
          ))}
        </dl>

        <dl className="space-y-3">
          {blocks.map(([k, v]) => (
            <div key={k} className="border-t border-stone-100 pt-3">
              <dt className="text-xs font-bold uppercase tracking-wider text-stone-500">{k}</dt>
              <dd className="whitespace-pre-line">{v || L.none}</dd>
            </div>
          ))}
        </dl>

        <dl className="grid gap-3 border-t border-stone-200 pt-3">
          {vet && <div><dt className="text-xs font-bold uppercase tracking-wider text-stone-500">{L.usualVet}</dt><dd>{vet}</dd></div>}
          {pet.contact_info && <div><dt className="text-xs font-bold uppercase tracking-wider text-stone-500">{L.owner}</dt><dd>{pet.contact_info}</dd></div>}
        </dl>
        {!sameLanguage && fresh && <p className="text-xs text-stone-500 italic">{L.machine}</p>}
      </article>
      )}

      <div className="flex gap-3 print:hidden">
        <button onClick={() => setPresenting(p => !p)} className="flex-1 flex items-center justify-center gap-2 bg-stone-900 text-white font-bold py-3.5 rounded-2xl">
          {presenting ? <Minimize2 className="w-5 h-5" aria-hidden="true" /> : <Maximize2 className="w-5 h-5" aria-hidden="true" />}
          {presenting ? t('common:actions.close') : t('sheet.showVet')}
        </button>
        <button onClick={() => window.print()} aria-label={t('sheet.print')} className="flex items-center justify-center gap-2 bg-white border border-stone-200 font-bold px-5 rounded-2xl">
          <Printer className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );
}
