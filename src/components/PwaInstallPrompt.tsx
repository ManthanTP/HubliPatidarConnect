import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { Button, Card, CardContent } from '@/components/ui';
import { isNativeApp } from '@/lib/capacitor';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'hpc-pwa-prompt-dismissed';

export function PwaInstallPrompt() {
  const { t } = useTranslation();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem(DISMISS_KEY) === 'true';
  });

  useEffect(() => {
    if (isNativeApp() || dismissed) return;
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, [dismissed]);

  if (isNativeApp() || dismissed || !deferredPrompt) {
    return null;
  }

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  return (
    <Card className="border-gold bg-surface-alt">
      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-ink">{t('pwa.installTitle')}</p>
          <p className="text-xs text-muted">{t('pwa.installDesc')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              void handleInstall();
            }}
          >
            <Icon icon={Download} size={14} />
            {t('pwa.installButton')}
          </Button>
          <button
            type="button"
            aria-label="Dismiss install prompt"
            onClick={() => {
              try {
                localStorage.setItem(DISMISS_KEY, 'true');
              } catch {
                // Ignore
              }
              setDismissed(true);
            }}
            className="rounded-button p-1.5 text-muted hover:text-ink"
          >
            <Icon icon={X} size={15} />
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
