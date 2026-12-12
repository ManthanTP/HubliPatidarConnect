import { motion } from 'framer-motion';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog } from '@/components/ui';
import { prefersReducedMotion } from '@/lib/haptics';

const SLIDES = ['tour.slide1', 'tour.slide2', 'tour.slide3', 'tour.slide4'] as const;

export function WelcomeTourDialog({ open, onComplete }: { open: boolean; onComplete: () => void }) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const reduced = prefersReducedMotion();

  const handleClose = () => {
    setStep(0);
    onComplete();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) handleClose();
      }}
      title={t('tour.welcomeTitle')}
    >
      <div className="space-y-5 text-center">
        {/* Lotus-open animated emblem (PRD F19) */}
        <motion.div
          key={step}
          initial={reduced ? false : { scale: 0.72, opacity: 0.4, rotate: -6 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ duration: reduced ? 0 : 0.35, ease: 'easeOut' }}
          className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-surface-alt"
          aria-hidden="true"
        >
          <svg viewBox="0 0 64 64" className="h-14 w-14 text-magenta">
            <path
              d="M32 10C26 20 26 36 32 46C38 36 38 20 32 10Z"
              fill="currentColor"
              opacity="0.9"
            />
            <path
              d="M28 46C18 39 13 26 16 17C23 21 29 33 28 46Z"
              fill="currentColor"
              opacity="0.6"
            />
            <path
              d="M36 46C46 39 51 26 48 17C41 21 35 33 36 46Z"
              fill="currentColor"
              opacity="0.6"
            />
            <circle cx="32" cy="50" r="3" fill="#C99A2E" />
          </svg>
        </motion.div>

        <p className="min-h-[3.5rem] text-sm leading-relaxed text-ink">
          {t(SLIDES[step] ?? 'tour.slide1')}
        </p>

        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {SLIDES.map((s, idx) => (
            <span
              key={s}
              className={
                idx === step ? 'h-2 w-6 rounded-full bg-magenta' : 'h-2 w-2 rounded-full bg-border'
              }
            />
          ))}
        </div>

        <div className="flex items-center justify-between pt-2">
          <Button size="sm" variant="ghost" onClick={handleClose}>
            {t('tour.skip')}
          </Button>
          {step < SLIDES.length - 1 ? (
            <Button
              size="sm"
              onClick={() => {
                setStep((s) => s + 1);
              }}
            >
              {t('tour.next')}
            </Button>
          ) : (
            <Button size="sm" onClick={handleClose}>
              {t('tour.finish')}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
