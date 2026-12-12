import { Head } from 'vite-react-ssg';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n';
import {
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  getPublicPath,
  getSiteUrl,
  isIndexingAllowed,
  PUBLIC_SEO,
  type PublicPageKey,
} from '@/lib/seo';

interface SeoHeadProps {
  title?: string;
  description?: string;
  lang?: SupportedLanguage;
  publicPage?: PublicPageKey;
  subSlug?: string;
  ogImageUrl?: string;
  extraJsonLd?: Record<string, unknown>[];
  noindex?: boolean;
}

export function SeoHead({
  title,
  description,
  lang = 'en',
  publicPage,
  subSlug,
  ogImageUrl,
  extraJsonLd,
  noindex = false,
}: SeoHeadProps) {
  const allowIndexing = isIndexingAllowed();
  const shouldIndex = allowIndexing && !noindex && Boolean(publicPage);
  const robotsContent = shouldIndex ? 'index, follow' : 'noindex, nofollow';

  const resolvedSeo = publicPage ? PUBLIC_SEO[publicPage][lang] : null;
  const resolvedTitle = title ?? resolvedSeo?.title ?? 'Hubli Patidar Connect';
  const resolvedDesc =
    description ?? resolvedSeo?.description ?? 'Hubli Patidar Samaj Community Platform';

  const siteUrl = getSiteUrl();
  const canonicalUrl = publicPage ? `${siteUrl}${getPublicPath(publicPage, lang, subSlug)}` : null;
  const resolvedOgImage =
    ogImageUrl ?? (publicPage ? `${siteUrl}/og/${publicPage}.png` : `${siteUrl}/icon-512.png`);

  return (
    <Head>
      <html lang={lang} />
      <title>{resolvedTitle}</title>
      <meta name="description" content={resolvedDesc} />
      <meta name="robots" content={robotsContent} />

      {canonicalUrl ? <link rel="canonical" href={canonicalUrl} /> : null}

      {publicPage
        ? SUPPORTED_LANGUAGES.map((altLang) => (
            <link
              key={altLang}
              rel="alternate"
              hrefLang={altLang}
              href={`${siteUrl}${getPublicPath(publicPage, altLang, subSlug)}`}
            />
          ))
        : null}
      {publicPage ? (
        <link
          rel="alternate"
          hrefLang="x-default"
          href={`${siteUrl}${getPublicPath(publicPage, 'en', subSlug)}`}
        />
      ) : null}

      {publicPage ? <meta property="og:title" content={resolvedTitle} /> : null}
      {publicPage ? <meta property="og:description" content={resolvedDesc} /> : null}
      {publicPage ? <meta property="og:type" content="website" /> : null}
      {canonicalUrl ? <meta property="og:url" content={canonicalUrl} /> : null}
      {publicPage ? <meta property="og:image" content={resolvedOgImage} /> : null}
      {publicPage ? <meta property="og:image:width" content="1200" /> : null}
      {publicPage ? <meta property="og:image:height" content="630" /> : null}
      {publicPage ? <meta name="twitter:card" content="summary_large_image" /> : null}
      {publicPage ? <meta name="twitter:image" content={resolvedOgImage} /> : null}

      {publicPage ? (
        <script type="application/ld+json">
          {JSON.stringify(buildOrganizationJsonLd(siteUrl))}
        </script>
      ) : null}
      {publicPage ? (
        <script type="application/ld+json">{JSON.stringify(buildWebsiteJsonLd(siteUrl))}</script>
      ) : null}
      {publicPage && extraJsonLd
        ? extraJsonLd.map((schema, idx) => (
            <script key={idx} type="application/ld+json">
              {JSON.stringify(schema)}
            </script>
          ))
        : null}
    </Head>
  );
}
