import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, type LucideIcon } from 'lucide-react';

// Card shown in place of a PetPanic Social feature when the user has neither
// the trial nor a paid plan. Sends them to /plan.
export default function SocialLock({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  const { t } = useTranslation('travel');
  const navigate = useNavigate();
  return (
    <section className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center flex-shrink-0"><Icon className="w-5 h-5 text-orange-600" aria-hidden="true" /></div>
        <div className="min-w-0">
          <h3 className="font-bold text-lg flex items-center gap-2" style={{ textWrap: 'balance' }}>
            {title} <Lock className="w-4 h-4 text-stone-400" aria-label={t('lock.badge')} />
          </h3>
          <p className="text-sm text-stone-500" style={{ textWrap: 'pretty' }}>{body}</p>
        </div>
      </div>
      <button onClick={() => navigate('/plan')} className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-5 rounded-2xl transition-all">
        {t('lock.cta')}
      </button>
    </section>
  );
}
