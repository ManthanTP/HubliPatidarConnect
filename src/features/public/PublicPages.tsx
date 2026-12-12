import { ArrowRight } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { BrandWaves } from '@/components/BrandWaves';
import { Icon, ModuleIcon, type ModuleIconName } from '@/components/Icon';
import { PreferencesBar } from '@/components/PreferencesBar';
import { SeoHead } from '@/components/SeoHead';
import { Button, Card, CardContent, PageTransition } from '@/components/ui';
import { changeAppLanguage, type SupportedLanguage } from '@/i18n';
import { isNativeApp } from '@/lib/capacitor';
import { getPublicPath, type PublicPageKey } from '@/lib/seo';

const COMMUNITY_MODULES: { icon: ModuleIconName; labelKey: string }[] = [
  { icon: 'members', labelKey: 'modules.members' },
  { icon: 'family-tree', labelKey: 'modules.familyTree' },
  { icon: 'events', labelKey: 'modules.events' },
  { icon: 'wadi-calendar', labelKey: 'modules.wadiCalendar' },
  { icon: 'businesses', labelKey: 'modules.businesses' },
  { icon: 'notices', labelKey: 'modules.notices' },
];

const MANDALS = [
  { id: 'moti-samaj', en: 'Moti Samaj', gu: 'મોટી સમાજ', hi: 'मोटी समाज' },
  { id: 'mahila-mandal', en: 'Mahila Mandal', gu: 'મહિલા મંડળ', hi: 'महिला मंडल' },
  { id: 'yuvak-mandal', en: 'Yuvak Mandal', gu: 'યુવક મંડળ', hi: 'युवक मंडल' },
  { id: 'yuvti-mandal', en: 'Yuvti Mandal', gu: 'યુવતી મંડળ', hi: 'युवती मंडल' },
];

function PublicLayout({
  lang,
  pageKey,
  children,
}: {
  lang: SupportedLanguage;
  pageKey: PublicPageKey;
  children: ReactNode;
}) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const navigate = useNavigate();

  useEffect(() => {
    void changeAppLanguage(lang);
  }, [lang]);

  useEffect(() => {
    if (isNativeApp()) {
      navigate('/app', { replace: true });
    }
  }, [navigate]);

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    void changeAppLanguage(nextLang);
    navigate(getPublicPath(pageKey, nextLang));
  };

  return (
    <div className="pt-safe pb-safe relative flex min-h-screen flex-col bg-bg text-ink">
      <SeoHead lang={lang} publicPage={pageKey} />
      <BrandWaves />

      <header className="relative z-10 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to={getPublicPath('home', lang)} className="flex items-center">
            <BrandLogo variant="horizontal" className="h-11 w-auto sm:h-12" />
          </Link>

          <nav aria-label="Public navigation" className="flex flex-wrap items-center gap-3">
            <Link
              to={getPublicPath('home', lang)}
              className="text-sm font-semibold text-ink hover:text-magenta"
            >
              {t('nav.home')}
            </Link>
            <Link
              to={getPublicPath('about', lang)}
              className="text-sm font-semibold text-ink hover:text-magenta"
            >
              {t('nav.about')}
            </Link>
            <Link to="/login" className="text-sm font-semibold text-magenta hover:underline">
              {t('nav.login')}
            </Link>
            <PreferencesBar compact onLanguageChange={handleLanguageChange} />
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>

      <footer className="relative z-10 border-t border-border bg-surface/90 py-6 text-center text-xs text-muted">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span>{t('publicHome.footerCopyright')}</span>
          <div className="flex gap-4">
            <Link to={getPublicPath('home', 'en')} className="hover:text-magenta">
              English
            </Link>
            <Link to={getPublicPath('home', 'gu')} className="hover:text-magenta">
              ગુજરાતી
            </Link>
            <Link to={getPublicPath('home', 'hi')} className="hover:text-magenta">
              हिन्दी
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function PublicHomePage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);

  return (
    <PublicLayout lang={lang} pageKey="home">
      <PageTransition className="space-y-10">
        <Card elevated className="p-6 sm:p-10">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">{t('publicHome.heroTitle')}</h1>
          <p className="mt-3 max-w-2xl text-base text-muted">{t('publicHome.heroSubtitle')}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="primary">
              <Link to="/login">
                {t('publicHome.ctaMemberLogin')}
                <Icon icon={ArrowRight} size={16} />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/signup">{t('publicHome.ctaJoinSamaj')}</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link to={getPublicPath('about', lang)}>{t('publicHome.ctaAboutSamaj')}</Link>
            </Button>
            {import.meta.env.DEV ? (
              <Button asChild variant="ghost">
                <Link to="/health">{t('health.title')}</Link>
              </Button>
            ) : null}
          </div>
        </Card>

        <section>
          <h2 className="text-xl font-bold text-ink">{t('publicHome.modulesHeading')}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {COMMUNITY_MODULES.map((item) => (
              <Card key={item.icon}>
                <CardContent className="flex flex-col items-center gap-3 p-5 text-center">
                  <ModuleIcon name={item.icon} size={36} />
                  <span className="text-sm font-semibold text-ink">{t(item.labelKey)}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </PageTransition>
    </PublicLayout>
  );
}

export function PublicAboutPage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);

  return (
    <PublicLayout lang={lang} pageKey="about">
      <PageTransition className="space-y-8">
        <Card elevated className="p-6 sm:p-10">
          <h1 className="text-3xl font-bold text-ink">{t('publicAbout.title')}</h1>
          <p className="mt-3 text-lg font-medium text-magenta">{t('publicAbout.lead')}</p>
          <p className="mt-4 text-base text-muted">{t('publicAbout.body')}</p>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          {MANDALS.map((mandal) => (
            <Card key={mandal.id}>
              <CardContent className="p-5">
                <h2 className="text-lg font-bold text-ink">{mandal[lang]}</h2>
                <p className="mt-1 text-xs text-muted">
                  {mandal.en} • {mandal.gu} • {mandal.hi}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </PageTransition>
    </PublicLayout>
  );
}
