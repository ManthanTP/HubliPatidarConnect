import { motion } from 'framer-motion';
import { BrandLogo } from '@/components/BrandLogo';

export interface SplashScreenProps {
  message?: string;
}

export function SplashScreen({ message }: SplashScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-brand px-6 text-center text-on-brand"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.78 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="flex flex-col items-center"
      >
        <BrandLogo variant="mark" className="h-24 w-24" />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="mt-5"
        >
          <p className="text-xl font-bold tracking-tight text-on-brand">Hubli Patidar</p>
          <p className="text-lg font-semibold text-gold">Connect</p>
        </motion.div>
        {message ? <p className="mt-3 text-xs text-on-brand/80">{message}</p> : null}
      </motion.div>
    </div>
  );
}
