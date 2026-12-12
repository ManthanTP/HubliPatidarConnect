import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 text-center text-ink">
      <BrandLogo variant="mark" className="h-16 w-16" />
      <h1 className="mt-6 text-2xl font-bold text-ink">{t('common.notFound')}</h1>
      <Link
        to="/"
        className="mt-4 rounded-button bg-magenta px-5 py-2.5 text-sm font-semibold text-on-magenta transition-transform hover:bg-magenta-hover active:scale-[0.98]"
      >
        {t('common.backHome')}
      </Link>
    </main>
  );
}
