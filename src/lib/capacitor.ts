import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useEffect, useState } from 'react';
import { closeTopOverlay } from '@/lib/overlayStack';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function syncNativeBars(theme: 'light' | 'dark'): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#1A0610' : '#5C1031' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // Ignore on unsupported platforms
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // Ignore
  }
}

export type BackButtonAction =
  | { type: 'closed-overlay' }
  | { type: 'exit-app' }
  | { type: 'go-home' }
  | { type: 'prompt-exit' }
  | { type: 'navigate-back' };

export const ROOT_TABS = ['/app', '/app/members', '/app/family', '/app/events', '/app/more'];
export const EXIT_ON_BACK_ROUTES = ['/login', '/signup', '/pending'];

export function resolveBackButtonAction(options: {
  pathname: string;
  canGoBack: boolean;
  nowMs: number;
  lastBackPressMs: number;
  overlayClosed: boolean;
}): BackButtonAction {
  if (options.overlayClosed) {
    return { type: 'closed-overlay' };
  }

  const { pathname, canGoBack, nowMs, lastBackPressMs } = options;

  if (EXIT_ON_BACK_ROUTES.some((route) => pathname === route)) {
    return { type: 'exit-app' };
  }

  if (pathname === '/app') {
    if (nowMs - lastBackPressMs < 2000) {
      return { type: 'exit-app' };
    }
    return { type: 'prompt-exit' };
  }

  if (ROOT_TABS.includes(pathname) && pathname !== '/app') {
    return { type: 'go-home' };
  }

  if (canGoBack) {
    return { type: 'navigate-back' };
  }

  return { type: 'go-home' };
}

export function useAndroidBackButton(options: {
  pathname: string;
  onGoHome: () => void;
  onNavigateBack: () => void;
  onPromptExit: () => void;
  confirmLeave?: () => boolean;
}): void {
  const { pathname, onGoHome, onNavigateBack, onPromptExit, confirmLeave } = options;

  useEffect(() => {
    if (!isNativeApp()) return;
    let lastBackPressMs = 0;

    const handlePromise = CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      const overlayClosed = closeTopOverlay();
      const nowMs = Date.now();
      const action = resolveBackButtonAction({
        pathname,
        canGoBack,
        nowMs,
        lastBackPressMs,
        overlayClosed,
      });

      if (action.type === 'closed-overlay') {
        return;
      }

      if (confirmLeave && !confirmLeave()) {
        return;
      }

      switch (action.type) {
        case 'exit-app':
          void CapacitorApp.exitApp();
          break;
        case 'prompt-exit':
          lastBackPressMs = nowMs;
          onPromptExit();
          break;
        case 'go-home':
          onGoHome();
          break;
        case 'navigate-back':
          onNavigateBack();
          break;
      }
    });

    return () => {
      void handlePromise.then((handle) => handle.remove());
    };
  }, [pathname, onGoHome, onNavigateBack, onPromptExit, confirmLeave]);
}

export function useNetworkStatus(): { isOnline: boolean } {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return true;
    return navigator.onLine;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const setOnline = () => {
      setIsOnline(true);
    };
    const setOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', setOnline);
    window.addEventListener('offline', setOffline);

    let cleanupNative: (() => void) | undefined;
    if (isNativeApp()) {
      void Network.getStatus()
        .then((status) => {
          setIsOnline(status.connected);
        })
        .catch(() => {});

      const listener = Network.addListener('networkStatusChange', (status) => {
        setIsOnline(status.connected);
      });
      cleanupNative = () => {
        void listener.then((handle) => handle.remove());
      };
    }

    return () => {
      window.removeEventListener('online', setOnline);
      window.removeEventListener('offline', setOffline);
      cleanupNative?.();
    };
  }, []);

  return { isOnline };
}
