import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/i18n/locales/en.json';
import gu from '@/i18n/locales/gu.json';
import hi from '@/i18n/locales/hi.json';

export const SUPPORTED_LANGUAGES = ['en', 'gu', 'hi'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_STORAGE_KEY = 'hpc-lang';

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  gu: 'ગુજરાતી',
  hi: 'हिन्दी',
};

export const resources = {
  en: { translation: en },
  gu: { translation: gu },
  hi: { translation: hi },
} as const;

export function isSupportedLanguage(lang: string | undefined): lang is SupportedLanguage {
  return lang === 'en' || lang === 'gu' || lang === 'hi';
}

function readInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'en';
  const pathSegment = window.location.pathname.split('/')[1];
  if (isSupportedLanguage(pathSegment)) {
    return pathSegment;
  }
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored && isSupportedLanguage(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export async function changeAppLanguage(lang: SupportedLanguage): Promise<void> {
  await i18n.changeLanguage(lang);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }
}

if (!i18n.isInitialized) {
  const initialLang = readInitialLanguage();
  void i18n.use(initReactI18next).init({
    resources,
    lng: initialLang,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });
  if (typeof document !== 'undefined') {
    document.documentElement.lang = initialLang;
  }
}

export default i18n;
