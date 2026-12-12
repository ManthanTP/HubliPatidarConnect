import { Globe, Monitor, Moon, Sun, Type } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import {
  changeAppLanguage,
  isSupportedLanguage,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/i18n';
import { cn } from '@/lib/cn';
import { useTheme, type FontScale, type ThemePreference } from '@/lib/themeContext';

interface PreferencesBarProps {
  compact?: boolean;
  showFontScale?: boolean;
  onLanguageChange?: (lang: SupportedLanguage) => void;
  className?: string;
}

const FONT_SCALES: { value: FontScale; labelKey: string }[] = [
  { value: 'sm', labelKey: 'preferences.fontSmall' },
  { value: 'md', labelKey: 'preferences.fontDefault' },
  { value: 'lg', labelKey: 'preferences.fontLarge' },
  { value: 'xl', labelKey: 'preferences.fontExtraLarge' },
];

export function PreferencesBar({
  compact = false,
  showFontScale = false,
  onLanguageChange,
  className,
}: PreferencesBarProps) {
  const { t, i18n } = useTranslation();
  const { theme, setTheme, fontScale, setFontScale } = useTheme();
  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.language) ? i18n.language : 'en';

  const cycleTheme = () => {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(theme) + 1) % order.length] ?? 'light';
    setTheme(next);
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <label className="inline-flex items-center gap-1.5 rounded-button border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink dark:border-muted/60">
        <Icon icon={Globe} size={14} className="text-magenta" />
        <span className="sr-only">{t('preferences.language')}</span>
        <select
          aria-label={t('preferences.language')}
          value={currentLang}
          onChange={(e) => {
            const nextLang = e.target.value as SupportedLanguage;
            if (onLanguageChange) {
              onLanguageChange(nextLang);
            } else {
              void changeAppLanguage(nextLang);
            }
          }}
          className="bg-transparent text-xs font-semibold text-ink focus:outline-none"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang} value={lang} className="bg-surface text-ink">
              {LANGUAGE_LABELS[lang]}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        onClick={cycleTheme}
        aria-label={`${t('preferences.theme')}: ${theme}`}
        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-button border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-alt dark:border-muted/60"
      >
        <Icon icon={ThemeIcon} size={14} className="text-magenta" />
        {!compact ? (
          <span>
            {theme === 'light'
              ? t('preferences.themeLight')
              : theme === 'dark'
                ? t('preferences.themeDark')
                : t('preferences.themeSystem')}
          </span>
        ) : null}
      </button>

      {showFontScale ? (
        <label className="inline-flex items-center gap-1.5 rounded-button border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink dark:border-muted/60">
          <Icon icon={Type} size={14} className="text-magenta" />
          <span className="sr-only">{t('preferences.fontSize')}</span>
          <select
            aria-label={t('preferences.fontSize')}
            value={fontScale}
            onChange={(e) => {
              setFontScale(e.target.value as FontScale);
            }}
            className="bg-transparent text-xs font-semibold text-ink focus:outline-none"
          >
            {FONT_SCALES.map((item) => (
              <option key={item.value} value={item.value} className="bg-surface text-ink">
                {t(item.labelKey)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}
