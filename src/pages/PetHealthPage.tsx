import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { ChevronLeft, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { emptyHealth, usePetHealth } from '../lib/petHealth';
import type { PetHealth } from '../types';

type TextField = 'microchip' | 'passport_number' | 'other_vaccines' | 'allergies' | 'conditions' | 'medications' | 'surgeries' | 'diet' | 'notes' | 'vet_name' | 'vet_phone';

export default function PetHealthPage() {
  const { t } = useTranslation('travel');
  const navigate = useNavigate();
  const { petId } = useParams();
  const { user, pets, showToast } = useApp();
  const pet = pets.find(p => p.id === petId);
  const { health, loading, save } = usePetHealth(pet?.id);
  const [form, setForm] = useState<PetHealth | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && pet && user) setForm(health ?? emptyHealth(pet.id, user.id));
  }, [loading, health, pet, user]);

  if (!pet) return <p className="text-stone-500">{t('noPets')}</p>;
  if (!form) return null;

  const set = <K extends keyof PetHealth>(key: K, value: PetHealth[K]) => setForm(f => f && { ...f, [key]: value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await save(form);
      showToast(t('health.saved'), 'success');
      navigate(`/viajes?pet=${pet.id}`);
    } catch (err) {
      console.error('pet_health save', err);
      showToast(t('common:errors.generic'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-600';
  const label = 'block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5';
  const card = 'bg-white rounded-3xl border border-stone-200 shadow-sm p-6 space-y-4';

  const text = (field: TextField, opts: { multiline?: boolean; placeholder?: string; type?: string } = {}) => (
    <div>
      <label htmlFor={`h-${field}`} className={label}>{t(`health.fields.${field}`)}</label>
      {opts.multiline ? (
        <textarea id={`h-${field}`} rows={2} value={form[field]} placeholder={opts.placeholder} onChange={e => set(field, e.target.value)} className={input} />
      ) : (
        <input id={`h-${field}`} type={opts.type ?? 'text'} value={form[field]} placeholder={opts.placeholder} onChange={e => set(field, e.target.value)} className={input} />
      )}
    </div>
  );

  const date = (field: 'birth_date' | 'rabies_vaccinated_at' | 'rabies_valid_until') => (
    <div>
      <label htmlFor={`h-${field}`} className={label}>{t(`health.fields.${field}`)}</label>
      <input id={`h-${field}`} type="date" value={form[field] ?? ''} onChange={e => set(field, e.target.value || null)} className={input} />
    </div>
  );

  return (
    <motion.form key="pet-health" onSubmit={handleSubmit} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 pb-10">
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => navigate(-1)} aria-label={t('common:actions.back')} className="p-3 bg-white rounded-full shadow-sm border border-stone-200"><ChevronLeft className="w-6 h-6" /></button>
        <div>
          <h2 className="text-2xl font-bold">{t('health.title')}</h2>
          <p className="text-sm text-stone-500">{pet.name}</p>
        </div>
      </div>

      <p className="flex gap-2 text-sm text-stone-600 bg-stone-100 rounded-2xl p-4"><Lock className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />{t('health.private')}</p>

      <fieldset className={card}>
        <legend className="font-bold text-lg px-1">{t('health.sections.basics')}</legend>
        <div className="grid grid-cols-2 gap-3">
          {date('birth_date')}
          <div>
            <label htmlFor="h-weight" className={label}>{t('health.fields.weight_kg')}</label>
            <input id="h-weight" type="number" inputMode="decimal" step="0.1" min="0" value={form.weight_kg ?? ''}
              onChange={e => set('weight_kg', e.target.value ? Number(e.target.value) : null)} className={input} />
          </div>
          <div>
            <label htmlFor="h-sex" className={label}>{t('health.fields.sex')}</label>
            <select id="h-sex" value={form.sex ?? ''} onChange={e => set('sex', (e.target.value || null) as PetHealth['sex'])} className={input}>
              <option value="">{t('health.fields.unknown')}</option>
              <option value="male">{t('health.fields.male')}</option>
              <option value="female">{t('health.fields.female')}</option>
            </select>
          </div>
          <div>
            <label htmlFor="h-sterilized" className={label}>{t('health.fields.sterilized')}</label>
            <select id="h-sterilized" value={form.sterilized == null ? '' : String(form.sterilized)} onChange={e => set('sterilized', e.target.value === '' ? null : e.target.value === 'true')} className={input}>
              <option value="">{t('health.fields.unknown')}</option>
              <option value="true">{t('health.fields.yes')}</option>
              <option value="false">{t('health.fields.no')}</option>
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className={card}>
        <legend className="font-bold text-lg px-1">{t('health.sections.documents')}</legend>
        {text('microchip', { type: 'text' })}
        {text('passport_number')}
      </fieldset>

      <fieldset className={card}>
        <legend className="font-bold text-lg px-1">{t('health.sections.rabies')}</legend>
        <div className="grid grid-cols-2 gap-3">
          {date('rabies_vaccinated_at')}
          {date('rabies_valid_until')}
        </div>
        {text('other_vaccines', { multiline: true, placeholder: t('health.fields.other_vaccines_ph') })}
      </fieldset>

      <fieldset className={card}>
        <legend className="font-bold text-lg px-1">{t('health.sections.medical')}</legend>
        {text('allergies', { multiline: true, placeholder: t('health.fields.allergies_ph') })}
        {text('conditions', { multiline: true })}
        {text('medications', { multiline: true, placeholder: t('health.fields.medications_ph') })}
        {text('surgeries', { multiline: true })}
        {text('diet', { multiline: true })}
        {text('notes', { multiline: true })}
      </fieldset>

      <fieldset className={card}>
        <legend className="font-bold text-lg px-1">{t('health.sections.vet')}</legend>
        {text('vet_name')}
        {text('vet_phone', { type: 'tel' })}
      </fieldset>

      <button type="submit" disabled={saving} className="w-full bg-orange-700 text-white font-bold py-4 rounded-2xl disabled:opacity-60">
        {saving ? t('common:actions.loading') : t('common:actions.save')}
      </button>
    </motion.form>
  );
}
