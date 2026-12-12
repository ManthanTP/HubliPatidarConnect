import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { hideNativeSplash } from '@/lib/capacitor';
import { ThemeProvider } from '@/lib/theme';

export function App() {
  useEffect(() => {
    void hideNativeSplash();
  }, []);

  return (
    <ThemeProvider>
      <ToastProvider>
        <Outlet />
      </ToastProvider>
    </ThemeProvider>
  );
}
