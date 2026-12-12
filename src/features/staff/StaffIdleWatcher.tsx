import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui/toastContext';
import { useAuth } from '@/features/auth/authHooks';
import { supabase } from '@/lib/supabase';

const DEFAULT_IDLE_MINUTES = 30;

export function StaffIdleWatcher() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();

  const isStaff =
    profile?.status === 'approved' && (profile.role === 'manager' || profile.role === 'admin');

  useEffect(() => {
    if (!isStaff || typeof window === 'undefined') return;

    let timeoutMinutes = DEFAULT_IDLE_MINUTES;
    let timerId: number | undefined;

    const scheduleLogout = () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        void logout().then(() => {
          toast({ title: t('staff.idleSignedOut') });
          navigate('/login', { replace: true });
        });
      }, timeoutMinutes * 60_000);
    };

    void supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'staff_idle_timeout_minutes')
      .maybeSingle()
      .then(({ data }) => {
        const rawVal = data?.value;
        const parsed =
          typeof rawVal === 'number'
            ? rawVal
            : typeof rawVal === 'string'
              ? Number.parseInt(rawVal, 10)
              : Number.NaN;
        if (Number.isFinite(parsed) && parsed > 0) {
          timeoutMinutes = parsed;
        }
        scheduleLogout();
      });

    const events = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'] as const;
    const onActivity = () => {
      scheduleLogout();
    };
    for (const evt of events) {
      window.addEventListener(evt, onActivity, { passive: true });
    }
    scheduleLogout();

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      for (const evt of events) {
        window.removeEventListener(evt, onActivity);
      }
    };
  }, [isStaff, logout, navigate, toast, t]);

  return null;
}
