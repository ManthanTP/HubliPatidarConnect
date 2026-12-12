import { ArrowRight, Calendar, Download, Mail, MapPin, Phone } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { BrandWaves } from '@/components/BrandWaves';
import { Icon, ModuleIcon, type ModuleIconName } from '@/components/Icon';
import { PreferencesBar } from '@/components/PreferencesBar';
import { SeoHead } from '@/components/SeoHead';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { changeAppLanguage, type SupportedLanguage } from '@/i18n';
import { isNativeApp } from '@/lib/capacitor';
import { getLocalizedTriple } from '@/lib/communityData';
import { PUBLIC_SITE_DATA } from '@/lib/publicData';
import {
  buildBreadcrumbJsonLd,
  buildEventJsonLd,
  buildWadiPlaceJsonLd,
  getPublicPath,
  getSiteUrl,
  type PublicPageKey,
} from '@/lib/seo';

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

function SafeMarkdownBlocks({ markdown }: { markdown: string }) {
  const lines = markdown.split(/\r?\n/);
  const elements: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`ul-${String(keyPrefix)}`} className="list-disc space-y-1.5 pl-5 text-sm text-ink">
          {listItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>,
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith('## ')) {
      flushList(idx);
      elements.push(
        <h2 key={idx} className="pt-3 text-lg font-bold text-ink">
          {line.slice(3)}
        </h2>,
      );
    } else if (line.startsWith('# ')) {
      flushList(idx);
      elements.push(
        <h2 key={idx} className="pt-2 text-xl font-bold text-ink">
          {line.slice(2)}
        </h2>,
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
    } else {
      flushList(idx);
      elements.push(
        <p key={idx} className="text-sm leading-relaxed text-muted">
          {line}
        </p>,
      );
    }
  });
  flushList(lines.length);
  return <div className="space-y-2">{elements}</div>;
}

function PublicLayout({
  lang,
  pageKey,
  subSlug,
  title,
  description,
  extraJsonLd,
  children,
}: {
  lang: SupportedLanguage;
  pageKey: PublicPageKey;
  subSlug?: string;
  title?: string;
  description?: string;
  extraJsonLd?: Record<string, unknown>[];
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
    navigate(getPublicPath(pageKey, nextLang, subSlug));
  };

  const navLinks: Array<{ key: PublicPageKey; label: string }> = [
    { key: 'home', label: t('nav.home') },
    { key: 'about', label: t('nav.about') },
    { key: 'events', label: t('modules.events') },
    { key: 'gallery', label: t('events.galleryTitle') },
    { key: 'wadi', label: t('wadi.title') },
    { key: 'committee', label: t('nav.committee') },
    { key: 'contact', label: 'Contact' },
  ];

  return (
    <div className="pt-safe pb-safe relative flex min-h-screen flex-col bg-bg text-ink">
      <SeoHead
        lang={lang}
        publicPage={pageKey}
        subSlug={subSlug}
        title={title}
        description={description}
        extraJsonLd={extraJsonLd}
      />
      <BrandWaves />

      <header className="relative z-10 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to={getPublicPath('home', lang)} className="flex items-center">
            <BrandLogo variant="horizontal" className="h-11 w-auto sm:h-12" />
          </Link>

          <nav aria-label="Public navigation" className="flex flex-wrap items-center gap-3">
            {navLinks.map((item) => (
              <Link
                key={item.key}
                to={getPublicPath(item.key, lang)}
                className="text-sm font-semibold text-ink hover:text-magenta"
              >
                {item.label}
              </Link>
            ))}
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

      <footer className="relative z-10 border-t border-border bg-surface/90 py-6 text-xs text-muted">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span>{t('publicHome.footerCopyright')}</span>
          <div className="flex flex-wrap gap-4">
            <Link to={getPublicPath('download', lang)} className="hover:text-magenta">
              {t('publicSite.downloadTitle')}
            </Link>
            <Link to={getPublicPath('privacy', lang)} className="hover:text-magenta">
              {t('publicSite.privacyTitle')}
            </Link>
            <Link to={getPublicPath('terms', lang)} className="hover:text-magenta">
              {t('publicSite.termsTitle')}
            </Link>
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
      <div className="space-y-10">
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
      </div>
    </PublicLayout>
  );
}

export function PublicAboutPage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();

  return (
    <PublicLayout
      lang={lang}
      pageKey="about"
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: t('nav.about'), path: getPublicPath('about', lang) },
        ]),
      ]}
    >
      <div className="space-y-8">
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
      </div>
    </PublicLayout>
  );
}

export function PublicEventsPage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();
  const events = PUBLIC_SITE_DATA.events;

  return (
    <PublicLayout
      lang={lang}
      pageKey="events"
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: t('publicSite.eventsTitle'), path: getPublicPath('events', lang) },
        ]),
      ]}
    >
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-ink">{t('publicSite.eventsTitle')}</h1>
        {events.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted">{t('events.noEvents')}</CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {events.map((ev) => {
              const title = getLocalizedTriple(ev.title_en, ev.title_gu, ev.title_hi, lang);
              return (
                <Link key={ev.id} to={getPublicPath('events', lang, ev.slug)} className="block">
                  <Card className="h-full overflow-hidden hover:border-magenta">
                    {ev.cover_url ? (
                      <img src={ev.cover_url} alt={title} className="h-44 w-full object-cover" />
                    ) : null}
                    <CardContent className="space-y-2 p-5">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-magenta">
                        <Icon icon={Calendar} size={13} />
                        <span>{new Date(ev.starts_at).toLocaleDateString()}</span>
                      </p>
                      <h2 className="text-lg font-bold text-ink">{title}</h2>
                      <p className="flex items-center gap-1.5 text-xs text-muted">
                        <Icon icon={MapPin} size={13} />
                        <span>{ev.venue}</span>
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export function PublicEventDetailPage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { slug } = useParams<{ slug: string }>();
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();
  const ev = PUBLIC_SITE_DATA.events.find((item) => item.slug === slug);

  if (!ev) {
    return (
      <PublicLayout lang={lang} pageKey="events">
        <Card>
          <CardContent className="space-y-3 p-6">
            <h1 className="text-2xl font-bold text-ink">{t('events.noEvents')}</h1>
            <Button asChild variant="outline" size="sm">
              <Link to={getPublicPath('events', lang)}>{t('publicSite.eventsTitle')}</Link>
            </Button>
          </CardContent>
        </Card>
      </PublicLayout>
    );
  }

  const title = getLocalizedTriple(ev.title_en, ev.title_gu, ev.title_hi, lang);
  const desc = getLocalizedTriple(ev.description_en, ev.description_gu, ev.description_hi, lang);
  const photos = PUBLIC_SITE_DATA.photos.filter((ph) => ph.event_id === ev.id);
  const urlPath = getPublicPath('events', lang, ev.slug);

  return (
    <PublicLayout
      lang={lang}
      pageKey="events"
      subSlug={ev.slug}
      title={`${title} | Hubli Patidar Samaj`}
      description={desc.slice(0, 155) || `${title} at ${ev.venue}`}
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: t('publicSite.eventsTitle'), path: getPublicPath('events', lang) },
          { name: title, path: urlPath },
        ]),
        buildEventJsonLd(siteUrl, {
          name: title,
          description: desc || `${title} at ${ev.venue}`,
          startDate: ev.starts_at,
          endDate: ev.ends_at,
          venue: ev.venue,
          urlPath,
          image: ev.cover_url,
        }),
      ]}
    >
      <div className="space-y-6">
        <Card elevated className="p-6 sm:p-8">
          <h1 className="text-3xl font-bold text-ink">{title}</h1>
          <p className="mt-2 text-sm font-semibold text-magenta">
            {new Date(ev.starts_at).toLocaleString()}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <Icon icon={MapPin} size={15} />
            <span>{ev.venue}</span>
          </p>
          {desc ? <p className="mt-4 whitespace-pre-line text-sm text-ink">{desc}</p> : null}
        </Card>

        {photos.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((ph) => (
              <a
                key={ph.id}
                href={ph.photo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block overflow-hidden rounded-tile border border-border"
              >
                <img
                  src={ph.thumbnail_url}
                  alt={ph.caption ?? title}
                  className="aspect-square w-full object-cover"
                />
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </PublicLayout>
  );
}

export function PublicGalleryPage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();
  const photos = PUBLIC_SITE_DATA.photos;

  return (
    <PublicLayout
      lang={lang}
      pageKey="gallery"
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: t('publicSite.galleryTitle'), path: getPublicPath('gallery', lang) },
        ]),
      ]}
    >
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-ink">{t('publicSite.galleryTitle')}</h1>
        {photos.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted">{t('events.noPhotos')}</CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((ph) => (
              <a
                key={ph.id}
                href={ph.photo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block overflow-hidden rounded-tile border border-border"
              >
                <img
                  src={ph.thumbnail_url}
                  alt={ph.caption ?? t('publicSite.galleryTitle')}
                  className="aspect-square w-full object-cover"
                />
              </a>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export function PublicWadiPage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();
  const page = PUBLIC_SITE_DATA.pages.find((p) => p.slug === 'wadi-rules');
  const wadiAddress = PUBLIC_SITE_DATA.settings.wadi_address;

  const fallbackBody =
    '## Samaj Wadi Guidelines\n- Verified Samaj members can view live date availability inside the Member App.\n- Please maintain cleanliness and municipal noise timings at Hubballi Samaj Wadi.';
  const body = page
    ? getLocalizedTriple(page.body_en, page.body_gu, page.body_hi, lang)
    : fallbackBody;

  return (
    <PublicLayout
      lang={lang}
      pageKey="wadi"
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: t('publicSite.wadiTitle'), path: getPublicPath('wadi', lang) },
        ]),
        buildWadiPlaceJsonLd(siteUrl, wadiAddress),
      ]}
    >
      <Card elevated className="p-6 sm:p-10">
        <h1 className="text-3xl font-bold text-ink">{t('publicSite.wadiTitle')}</h1>
        <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-magenta">
          <Icon icon={MapPin} size={15} />
          <span>{wadiAddress}</span>
        </p>
        <div className="mt-5">
          <SafeMarkdownBlocks markdown={body} />
        </div>
      </Card>
    </PublicLayout>
  );
}

export function PublicCommitteePage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();
  const posts = PUBLIC_SITE_DATA.committee;

  return (
    <PublicLayout
      lang={lang}
      pageKey="committee"
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: t('publicSite.committeeTitle'), path: getPublicPath('committee', lang) },
        ]),
      ]}
    >
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-ink">{t('publicSite.committeeTitle')}</h1>
        {posts.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted">{t('groups.noBearers')}</CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {posts.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="space-y-1 p-5">
                  <p className="text-base font-bold text-ink">{entry.person_name}</p>
                  <p className="text-sm font-semibold text-magenta">{entry.post_title}</p>
                  <p className="text-xs text-muted">
                    {getLocalizedTriple(
                      entry.group_name_en,
                      entry.group_name_gu,
                      entry.group_name_hi,
                      lang,
                    )}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export function PublicContactPage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();
  const { wadi_address, public_contact_email, public_contact_phone } = PUBLIC_SITE_DATA.settings;

  return (
    <PublicLayout
      lang={lang}
      pageKey="contact"
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: t('publicSite.contactTitle'), path: getPublicPath('contact', lang) },
        ]),
      ]}
    >
      <Card elevated className="p-6 sm:p-10">
        <h1 className="text-3xl font-bold text-ink">{t('publicSite.contactTitle')}</h1>
        <div className="mt-6 space-y-3 text-sm text-ink">
          <p className="flex items-center gap-2">
            <Icon icon={MapPin} size={16} className="text-magenta" />
            <span>{wadi_address}</span>
          </p>
          {public_contact_phone ? (
            <p className="flex items-center gap-2">
              <Icon icon={Phone} size={16} className="text-magenta" />
              <span>{public_contact_phone}</span>
            </p>
          ) : null}
          {public_contact_email ? (
            <p className="flex items-center gap-2">
              <Icon icon={Mail} size={16} className="text-magenta" />
              <span>{public_contact_email}</span>
            </p>
          ) : null}
        </div>
      </Card>
    </PublicLayout>
  );
}

export function PublicDownloadPage({ lang = 'en' }: { lang?: SupportedLanguage }) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();
  const apkUrl = PUBLIC_SITE_DATA.settings.apk_url;

  return (
    <PublicLayout
      lang={lang}
      pageKey="download"
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: t('publicSite.downloadTitle'), path: getPublicPath('download', lang) },
        ]),
      ]}
    >
      <Card elevated className="p-6 sm:p-10">
        <h1 className="text-3xl font-bold text-ink">{t('publicSite.downloadTitle')}</h1>
        <p className="mt-3 text-sm text-muted">{t('publicSite.installPwaHint')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {apkUrl ? (
            <Button asChild variant="primary">
              <a href={apkUrl} target="_blank" rel="noopener noreferrer">
                <Icon icon={Download} size={16} />
                {t('publicSite.androidApk')}
              </a>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link to="/login">{t('nav.login')}</Link>
          </Button>
        </div>
      </Card>
    </PublicLayout>
  );
}

export function PublicCmsPage({
  lang = 'en',
  slug,
}: {
  lang?: SupportedLanguage;
  slug: 'privacy' | 'terms';
}) {
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const siteUrl = getSiteUrl();
  const page = PUBLIC_SITE_DATA.pages.find((p) => p.slug === slug);
  const title = slug === 'privacy' ? t('publicSite.privacyTitle') : t('publicSite.termsTitle');
  const fallback =
    slug === 'privacy'
      ? '## Privacy Commitment\nMember contacts and family private dates are protected by database row-level security.'
      : '## Terms of Community Use\nVerified member access is strictly for Hubli Patidar Samaj families.';

  const body = page ? getLocalizedTriple(page.body_en, page.body_gu, page.body_hi, lang) : fallback;

  return (
    <PublicLayout
      lang={lang}
      pageKey={slug}
      extraJsonLd={[
        buildBreadcrumbJsonLd(siteUrl, [
          { name: t('nav.home'), path: getPublicPath('home', lang) },
          { name: title, path: getPublicPath(slug, lang) },
        ]),
      ]}
    >
      <Card elevated className="p-6 sm:p-10">
        <h1 className="text-3xl font-bold text-ink">{title}</h1>
        <div className="mt-5">
          <SafeMarkdownBlocks markdown={body} />
        </div>
      </Card>
    </PublicLayout>
  );
}
