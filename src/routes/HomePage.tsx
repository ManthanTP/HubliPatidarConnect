import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { BrandWaves } from '@/components/BrandWaves';
import { Icon, ModuleIcon, type ModuleIconName } from '@/components/Icon';

interface ModuleItem {
  icon: ModuleIconName;
  labelKey: string;
}

const COMMUNITY_MODULES: ModuleItem[] = [
  { icon: 'members', labelKey: 'modules.members' },
  { icon: 'family-tree', labelKey: 'modules.familyTree' },
  { icon: 'events', labelKey: 'modules.events' },
  { icon: 'wadi-calendar', labelKey: 'modules.wadiCalendar' },
  { icon: 'businesses', labelKey: 'modules.businesses' },
  { icon: 'notices', labelKey: 'modules.notices' },
];

export function HomePage() {
  const { t } = useTranslation();

  return (
    <main className="relative min-h-screen bg-bg px-4 py-10 text-ink sm:px-6 sm:py-16">
      <BrandWaves />
      <div className="relative z-10 mx-auto max-w-3xl">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-card border border-border bg-surface p-6 shadow-brand sm:p-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <BrandLogo variant="horizontal" className="h-14 w-auto sm:h-16" />
            <span className="rounded-chip bg-surface-alt px-3 py-1 text-xs font-semibold text-brand">
              {t('home.badge')}
            </span>
          </div>

          <h1 className="mt-6 text-3xl font-bold text-ink sm:text-4xl">{t('home.heading')}</h1>
          <p className="mt-3 text-base text-muted">{t('home.description')}</p>

          {import.meta.env.DEV ? (
            <div className="mt-6">
              <Link
                to="/health"
                className="inline-flex items-center gap-2 rounded-button bg-magenta px-5 py-3 text-sm font-semibold text-on-magenta transition-transform hover:bg-magenta-hover active:scale-[0.98]"
              >
                {t('home.openHealth')}
                <Icon icon={ArrowRight} size={16} />
              </Link>
            </div>
          ) : null}
        </motion.section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold text-ink">{t('home.modulesHeading')}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {COMMUNITY_MODULES.map((item) => (
              <div
                key={item.icon}
                className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface p-5 text-center shadow-brand-sm"
              >
                <ModuleIcon name={item.icon} size={36} />
                <span className="text-sm font-semibold text-ink">{t(item.labelKey)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
