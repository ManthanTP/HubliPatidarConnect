import type { SupportedLanguage } from '@/i18n';

export type PublicPageKey =
  | 'home'
  | 'about'
  | 'events'
  | 'gallery'
  | 'wadi'
  | 'committee'
  | 'contact'
  | 'download'
  | 'privacy'
  | 'terms';

interface SeoMetaEntry {
  title: string;
  description: string;
}

export const PUBLIC_SEO: Record<PublicPageKey, Record<SupportedLanguage, SeoMetaEntry>> = {
  home: {
    en: {
      title: 'Hubli Patidar Connect | Hubli Patidar Samaj',
      description:
        'Official community platform for Hubli Patidar Samaj in Hubballi — events, wadi information, gallery, and member access.',
    },
    gu: {
      title: 'હુબલી પાટીદાર કનેક્ટ | હુબલી પાટીદાર સમાજ',
      description: 'હુબલી પાટીદાર સમાજનું અધિકૃત સમુદાય મંચ — કાર્યક્રમો, વાડી માહિતી, ગેલેરી અને સભ્ય પ્રવેશ.',
    },
    hi: {
      title: 'हुबली पाटीदार कनेक्ट | हुबली पाटीदार समाज',
      description:
        'हुबली पाटीदार समाज का आधिकारिक मंच — समाज कार्यक्रम, वाडी जानकारी, गैलरी और सदस्य सेवाएं।',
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
  events: {
    en: {
      title: 'Samaj Events | Hubli Patidar Samaj Hubballi',
      description:
        'Public community events, festivals, and gatherings hosted by Hubli Patidar Samaj in Hubballi, Karnataka.',
    },
    gu: {
      title: 'સમાજ કાર્યક્રમો | હુબલી પાટીદાર સમાજ',
      description: 'હુબલી પાટીદાર સમાજ દ્વારા આયોજિત જાહેર કાર્યક્રમો, ઉત્સવો અને સમુદાય સમારોહની વિગતો.',
    },
    hi: {
      title: 'समाज कार्यक्रम | हुबली पाटीदार समाज',
      description: 'हुबली पाटीदार समाज, कर्नाटक द्वारा आयोजित सार्वजनिक कार्यक्रम और उत्सव देखें।',
    },
  },
  gallery: {
    en: {
      title: 'Samaj Photo Gallery | Hubli Patidar Connect',
      description:
        'Photos and highlights from public community events and festivals at Hubli Patidar Samaj.',
    },
    gu: {
      title: 'સમુદાય ફોટો ગેલેરી | હુબલી પાટીદાર સમાજ',
      description: 'હુબલી પાટીદાર સમાજના જાહેર કાર્યક્રમો અને ઉત્સવોની યાદગાર તસવીરો જુઓ.',
    },
    hi: {
      title: 'समुदाय फोटो गैलरी | हुबली पाटीदार समाज',
      description: 'हुबली पाटीदार समाज के सार्वजनिक कार्यक्रमों और उत्सवों की झलकियाँ देखें।',
    },
  },
  wadi: {
    en: {
      title: 'Patidar Samaj Hubli Wadi Info & Rules',
      description:
        'Facility guidelines, rules, and coordinator details for the Hubli Patidar Samaj Wadi in Hubballi, Karnataka.',
    },
    gu: {
      title: 'પાટીદાર સમાજ હુબલી વાડી માહિતી અને નિયમો',
      description: 'હુબલી પાટીદાર સમાજ વાડીના નિયમો, સુવિધા માર્ગદર્શિકા અને સંપર્ક વિગતો.',
    },
    hi: {
      title: 'पाटीदार समाज हुबली वाडी जानकारी व नियम',
      description: 'हुबली पाटीदार समाज वाडी, कर्नाटक के उपयोग नियम, दिशानिर्देश और संपर्क विवरण।',
    },
  },
  committee: {
    en: {
      title: 'Samaj Committee | Hubli Patidar Samaj',
      description:
        'Public office bearers and committee leads serving across Hubli Patidar Samaj mandals.',
    },
    gu: {
      title: 'સમાજ સમિતિ | હુબલી પાટીદાર સમાજ',
      description: 'હુબલી પાટીદાર સમાજના ચારેય મંડળોના જાહેર હોદ્દેદારો અને સમિતિ સભ્યો.',
    },
    hi: {
      title: 'समाज समिति | हुबली पाटीदार समाज',
      description: 'हुबली पाटीदार समाज के चारों मंडलों के सार्वजनिक पदाधिकारी और समिति नेतृत्व।',
    },
  },
  contact: {
    en: {
      title: 'Contact Hubli Patidar Samaj | Hubballi',
      description:
        'Reach the Hubli Patidar Samaj office and Samaj Wadi team in Hubballi, Karnataka.',
    },
    gu: {
      title: 'સંપર્ક કરો | હુબલી પાટીદાર સમાજ',
      description: 'હુબલી પાટીદાર સમાજ કાર્યાલય અને સમાજ વાડીનો સંપર્ક કરવાની વિગતો.',
    },
    hi: {
      title: 'संपर्क करें | हुबली पाटीदार समाज',
      description: 'हुबली पाटीदार समाज कार्यालय और समाज वाडी टीम, हुबली कर्नाटक से संपर्क करें।',
    },
  },
  download: {
    en: {
      title: 'Download Hubli Patidar Connect App',
      description:
        'Install the Hubli Patidar Connect Android APK or add the progressive web app for Samaj members.',
    },
    gu: {
      title: 'હુબલી પાટીદાર કનેક્ટ એપ ડાઉનલોડ કરો',
      description: 'સમાજના સભ્યો માટે હુબલી પાટીદાર કનેક્ટ એન્ડ્રોઇડ એપ અથવા વેબ એપ ઇન્સ્ટોલ કરો.',
    },
    hi: {
      title: 'हुबली पाटीदार कनेक्ट ऐप डाउनलोड करें',
      description: 'हुबली पाटीदार समाज सदस्यों के लिए एंड्रॉइड ऐप या वेब ऐप इंस्टॉल करें।',
    },
  },
  privacy: {
    en: {
      title: 'Privacy Policy | Hubli Patidar Connect',
      description:
        'How Hubli Patidar Connect protects member contact privacy and private family records.',
    },
    gu: {
      title: 'ગોપનીયતા નીતિ | હુબલી પાટીદાર કનેક્ટ',
      description: 'હુબલી પાટીદાર કનેક્ટ સભ્યોના ફોન નંબર અને કુટુંબની ખાનગી માહિતીની સુરક્ષા કેવી રીતે કરે છે.',
    },
    hi: {
      title: 'गोपनीयता नीति | हुबली पाटीदार कनेक्ट',
      description: 'हुबली पाटीदार कनेक्ट सदस्यों के संपर्क और निजी पारिवारिक डेटा की सुरक्षा कैसे करता है।',
    },
  },
  terms: {
    en: {
      title: 'Terms of Use | Hubli Patidar Connect',
      description:
        'Community usage terms and responsible directory guidelines for Hubli Patidar Connect.',
    },
    gu: {
      title: 'ઉપયોગની શરતો | હુબલી પાટીદાર કનેક્ટ',
      description: 'હુબલી પાટીદાર કનેક્ટ સમુદાય ડિરેક્ટરીના ઉપયોગ માટેની શરતો અને નિયમો.',
    },
    hi: {
      title: 'उपयोग की शर्तें | हुबली पाटीदार कनेक्ट',
      description: 'हुबली पाटीदार कनेक्ट समुदाय मंच के उपयोग की शर्तें और दिशानिर्देश।',
    },
  },
};

const ROUTE_SUFFIX: Record<PublicPageKey, string> = {
  home: '',
  about: '/about',
  events: '/events',
  gallery: '/gallery',
  wadi: '/wadi',
  committee: '/committee',
  contact: '/contact',
  download: '/download',
  privacy: '/privacy',
  terms: '/terms',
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

export function getPublicPath(
  page: PublicPageKey,
  lang: SupportedLanguage,
  subSlug?: string,
): string {
  const prefix = lang === 'en' ? '' : `/${lang}`;
  const base = `${prefix}${ROUTE_SUFFIX[page]}`;
  if (subSlug && page === 'events') {
    return `${base}/${subSlug}`;
  }
  return base || '/';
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

export function buildBreadcrumbJsonLd(
  siteUrl: string,
  items: Array<{ name: string; path: string }>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

export function buildEventJsonLd(
  siteUrl: string,
  event: {
    name: string;
    description: string;
    startDate: string;
    endDate?: string | null;
    venue: string;
    urlPath: string;
    image?: string | null;
  },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.name,
    description: event.description,
    startDate: event.startDate,
    ...(event.endDate ? { endDate: event.endDate } : {}),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: event.venue,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Hubballi',
        addressRegion: 'Karnataka',
        addressCountry: 'IN',
      },
    },
    image: event.image ? [event.image] : [`${siteUrl}/og/events.png`],
    url: `${siteUrl}${event.urlPath}`,
    organizer: {
      '@type': 'Organization',
      name: 'Hubli Patidar Samaj',
      url: siteUrl,
    },
  };
}

export function buildWadiPlaceJsonLd(siteUrl: string, address: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: 'Hubli Patidar Samaj Wadi',
    url: `${siteUrl}/wadi`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: address,
      addressLocality: 'Hubballi',
      addressRegion: 'Karnataka',
      addressCountry: 'IN',
    },
  };
}
