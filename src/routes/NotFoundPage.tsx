import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { SeoHead } from '@/components/SeoHead';
import { Button } from '@/components/ui';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 text-center text-ink">
      <SeoHead title={`${t('common.notFound')} | Hubli Patidar Connect`} noindex />
      <BrandLogo variant="mark" className="h-16 w-16" />
      <h1 className="mt-6 text-2xl font-bold text-ink">{t('common.notFound')}</h1>
      <Button asChild className="mt-4">
        <Link to="/">{t('common.backHome')}</Link>
      </Button>
    </main>
  );
}
