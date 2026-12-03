import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Dog, MapPin, Bell, ChevronRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../context/AppContext';

const steps = [
  {
    icon: Dog,
    color: 'bg-orange-100 text-orange-600',
    key: 'pet',
    action: '/pets/register',
  },
  {
    icon: MapPin,
    color: 'bg-emerald-100 text-emerald-600',
    key: 'zone',
    action: '/zones',
  },
  {
    icon: Bell,
    color: 'bg-sky-100 text-sky-600',
    key: 'notifications',
    action: null,
  },
];

export default function Onboarding() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const { pets, walkingZones, userProfile } = useApp();
  const [currentStep, setCurrentStep] = useState(0);
  // LO-06 fix: read localStorage once via useState initializer instead of
  // on every render. Prevents the onboarding card from briefly flashing
  // on every navigation that re-mounts HomePage.
  const [dismissed, setDismissed] = useState(() =>
    typeof localStorage !== 'undefined' && localStorage.getItem('onboarding-complete') !== null
  );

  // Only show the steps the user hasn't done yet: a person who already has a
  // pet shouldn't be told to register one.
  const done: Record<string, boolean> = {
    pet: pets.length > 0,
    zone: !!userProfile?.primary_zone_id || walkingZones.some(z => z.is_member),
    notifications: typeof Notification !== 'undefined' && Notification.permission !== 'default',
  };
  const pending = steps.filter(s => !done[s.key]);

  if (dismissed || pending.length === 0) return null;

  const stepIndex = Math.min(currentStep, pending.length - 1);
  const step = pending[stepIndex];
  const isLast = stepIndex === pending.length - 1;

  const handleAction = () => {
    if (step.action) {
      navigate(step.action);
    }
    if (isLast) {
      localStorage.setItem('onboarding-complete', 'true');
      setDismissed(true);
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleSkip = () => {
    localStorage.setItem('onboarding-complete', 'true');
    setDismissed(true);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="bg-white rounded-3xl border-2 border-orange-200 shadow-lg shadow-orange-50 overflow-hidden"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-orange-600">{t('onboarding.heading')}</span>
              <span className="text-xs text-stone-500">{t('onboarding.progress', { current: stepIndex + 1, total: pending.length })}</span>
            </div>
            <button onClick={handleSkip} aria-label={t('onboarding.dismiss')} className="p-3 -m-3 text-stone-400 hover:text-stone-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-xl">
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step.key}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-3"
            >
              <div className={`w-12 h-12 rounded-2xl ${step.color} flex items-center justify-center`}>
                <step.icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold">{t(`onboarding.steps.${step.key}.title`)}</h3>
              <p className="text-stone-500 text-sm leading-relaxed">{t(`onboarding.steps.${step.key}.description`)}</p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center gap-3 pt-2">
            <button onClick={handleAction}
              className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-2xl transition-colors flex items-center justify-center gap-2 text-sm">
              {t(`onboarding.steps.${step.key}.action`)}
              <ChevronRight className="w-4 h-4" />
            </button>
            {!isLast && (
              <button onClick={() => setCurrentStep(prev => prev + 1)}
                className="text-stone-500 text-xs font-medium hover:text-stone-600 transition-colors px-3 py-3">
                {t('onboarding.skip')}
              </button>
            )}
          </div>

          {/* Progress dots */}
          <div className="flex justify-center gap-2 pt-1">
            {pending.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full transition-colors ${i === stepIndex ? 'bg-orange-600' : i < stepIndex ? 'bg-orange-300' : 'bg-stone-200'}`} />
            ))}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
