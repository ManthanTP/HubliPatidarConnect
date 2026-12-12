import type { SupportedLanguage } from '@/i18n';

export type PublicPageKey = 'home' | 'about';

interface SeoMetaEntry {
  title: string;
  description: string;
}

export const PUBLIC_SEO: Record<PublicPageKey, Record<SupportedLanguage, SeoMetaEntry>> = {
  home: {
    en: {
      title: 'Hubli Patidar Connect | Hubli Patidar Samaj',
      description:
        'Official community platform for Hubli Patidar Samaj in Hubballi — members, family trees, events, wadi calendar, businesses, and notices.',
    },
    gu: {
      title: 'હુબલી પાટીદાર કનેક્ટ | હુબલી પાટીદાર સમાજ',
      description:
        'હુબલી પાટીદાર સમાજનું અધિકૃત સમુદાય મંચ — સભ્યો, કુટુંબ વૃક્ષ, કાર્યક્રમો, વાડી કેલેન્ડર, વ્યવસાયો અને સૂચનાઓ.',
    },
    hi: {
      title: 'हुबली पाटीदार कनेक्ट | हुबली पाटीदार समाज',
      description:
        'हुबली पाटीदार समाज का आधिकारिक मंच — सदस्य निर्देशिका, परिवार वृक्ष, कार्यक्रम, वाडी कैलेंडर, व्यवसाय और सूचनाएं।',
    },
  },
  about: {
    en: {
      title: 'About Hubli Patidar Samaj | Hubli Patidar Connect',
      description:
        'Learn about the Hubli Patidar Samaj in Hubballi, Karnataka and our four mandals: Moti Samaj, Mahila, Yuvak, and Yuvti Mandal.',
    },
    gu: {
      title: 'હુબલી પાટીદાર સમાજ વિશે | હુબલી પાટીદાર કનેક્ટ',
      description:
        'હુબલી પાટીદાર સમાજ, કર્ણાટક અને અમારા ચાર મંડળો વિશે જાણો: મોટી સમાજ, મહિલા, યુવક અને યુવતી મંડળ.',
    },
    hi: {
      title: 'हुबली पाटीदार समाज के बारे में | हुबली पाटीदार कनेक्ट',
      description:
        'हुबली पाटीदार समाज, कर्नाटक और हमारे चार मंडलों मोटी समाज, महिला, युवक व युवती मंडल के बारे में जानें।',
    },
  },
};

export function isIndexingAllowed(): boolean {
  return import.meta.env.VITE_ALLOW_INDEXING === 'true';
}

export function getSiteUrl(): string {
  return (import.meta.env.VITE_SITE_URL ?? 'https://hublipatidarconnect.vercel.app').replace(
    /\/+$/,
    '',
  );
}

export function getPublicPath(page: PublicPageKey, lang: SupportedLanguage): string {
  const prefix = lang === 'en' ? '' : `/${lang}`;
  if (page === 'home') {
    return prefix || '/';
  }
  return `${prefix}/about`;
}

export function buildOrganizationJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Hubli Patidar Connect',
    alternateName: 'Hubli Patidar Samaj',
    url: siteUrl,
    logo: `${siteUrl}/icon-512.png`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Hubballi',
      addressRegion: 'Karnataka',
      addressCountry: 'IN',
    },
  };
}

export function buildWebsiteJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Hubli Patidar Connect',
    url: siteUrl,
    inLanguage: ['en', 'gu', 'hi'],
  };
}
