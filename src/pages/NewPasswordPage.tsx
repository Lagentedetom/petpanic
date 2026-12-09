import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronLeft, Lock, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { supabase, RECOVERY_FLAG } from '../lib/supabase';

const MIN_LENGTH = 8;

// Choose a new password. Reached from a recovery email link (App.tsx sends
// the user here) or from "Cambiar contraseña" in the profile.
export default function NewPasswordPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const fromRecovery = !!sessionStorage.getItem(RECOVERY_FLAG);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_LENGTH) { setError(t('newPassword.tooShort', { count: MIN_LENGTH })); return; }
    if (password !== confirm) { setError(t('newPassword.mismatch')); return; }
    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (updateError) {
      console.error('Update password error:', updateError);
      setError(updateError.message || t('newPassword.error'));
      return;
    }
    sessionStorage.removeItem(RECOVERY_FLAG);
    setDone(true);
  };

  const leave = () => {
    sessionStorage.removeItem(RECOVERY_FLAG);
    navigate(fromRecovery ? '/' : '/profile');
  };

  const inputClass = 'w-full bg-stone-50 border border-stone-200 rounded-2xl pl-12 pr-5 py-3 outline-none focus:ring-2 focus:ring-orange-500 transition-all';

  return (
    <motion.div key="new-password" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 pb-20">
      <div className="flex items-center gap-4">
        <button onClick={leave} aria-label={t('common:actions.back')} className="p-3 bg-white rounded-full shadow-sm border border-stone-200"><ChevronLeft className="w-6 h-6" /></button>
        <h2 className="text-2xl font-bold" style={{ textWrap: 'balance' }}>{t('newPassword.title')}</h2>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm space-y-6">
        {done ? (
          <div className="space-y-6 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" aria-hidden="true" />
            <p className="text-stone-700 font-medium" style={{ textWrap: 'pretty' }}>{t('newPassword.done')}</p>
            <button onClick={leave} className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 px-6 rounded-2xl transition-all">
              {t('newPassword.continue')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <p className="text-stone-500 text-sm leading-relaxed" style={{ textWrap: 'pretty' }}>
              {fromRecovery ? t('newPassword.introRecovery') : t('newPassword.intro')}
            </p>
            <div className="space-y-1">
              <label htmlFor="new-password" className="text-xs font-bold uppercase tracking-widest text-stone-500 ml-2">{t('newPassword.password')}</label>
              <div className="relative">
                <Lock aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input id="new-password" type="password" required minLength={MIN_LENGTH} value={password}
                  onChange={e => setPassword(e.target.value)} autoComplete="new-password" className={inputClass} />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="new-password-confirm" className="text-xs font-bold uppercase tracking-widest text-stone-500 ml-2">{t('newPassword.confirm')}</label>
              <div className="relative">
                <Lock aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input id="new-password-confirm" type="password" required minLength={MIN_LENGTH} value={confirm}
                  onChange={e => setConfirm(e.target.value)} autoComplete="new-password" className={inputClass} />
              </div>
            </div>
            {error && <p role="alert" className="text-red-600 text-xs font-medium px-2">{error}</p>}
            <button type="submit" disabled={saving}
              className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-bold py-4 px-6 rounded-2xl transition-all shadow-lg shadow-orange-100 mt-4">
              {saving ? t('newPassword.saving') : t('newPassword.submit')}
            </button>
          </form>
        )}
      </div>
    </motion.div>
  );
}
