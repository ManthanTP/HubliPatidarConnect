import { zodResolver } from '@hookform/resolvers/zod';
import { Clock, LockKeyhole, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { BrandLogo } from '@/components/BrandLogo';
import { BrandWaves } from '@/components/BrandWaves';
import { Icon } from '@/components/Icon';
import { PreferencesBar } from '@/components/PreferencesBar';
import { SeoHead } from '@/components/SeoHead';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { supabase } from '@/lib/supabase';

export function PendingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { family, profile, refreshProfile, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <main className="pt-safe pb-safe relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-ink">
      <SeoHead title={`${t('auth.pendingTitle')} | Hubli Patidar Connect`} noindex />
      <BrandWaves />
      <div className="relative z-10 w-full max-w-md space-y-4">
        <div className="flex justify-end">
          <PreferencesBar compact />
        </div>
        <Card elevated className="text-center">
          <CardHeader>
            <div className="mx-auto mb-3 flex justify-center">
              <BrandLogo variant="horizontal" className="h-12 w-auto" />
            </div>
            <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-alt">
              <Icon icon={Clock} size={24} className="text-magenta" />
            </div>
            <CardTitle>{t('auth.pendingTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted">{t('auth.pendingBody')}</p>

            {profile?.is_family_head && family?.code ? (
              <div className="rounded-tile border border-border bg-surface-alt p-3">
                <p className="text-xs font-medium text-muted">{t('auth.familyCodeNotice')}</p>
                <p className="mt-1 font-mono text-lg font-bold text-ink">{family.code}</p>
              </div>
            ) : null}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button
                variant="primary"
                onClick={() => {
                  void handleRefresh();
                }}
                loading={refreshing}
              >
                <Icon icon={RefreshCw} size={16} />
                {t('auth.checkStatus')}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void handleLogout();
                }}
              >
                <Icon icon={LogOut} size={16} />
                {t('common.logout')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

export function RejectedPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <main className="pt-safe pb-safe relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-ink">
      <SeoHead title={`${t('auth.rejectedTitle')} | Hubli Patidar Connect`} noindex />
      <BrandWaves />
      <Card elevated className="relative z-10 w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-alt">
            <Icon icon={ShieldAlert} size={24} className="text-error dark:text-magenta" />
          </div>
          <Badge variant="error" className="mx-auto">
            REJECTED
          </Badge>
          <CardTitle className="mt-3">{t('auth.rejectedTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted">{t('auth.rejectedBody')}</p>
          <Button
            variant="outline"
            onClick={() => {
              void logout().then(() => {
                navigate('/login', { replace: true });
              });
            }}
          >
            <Icon icon={LogOut} size={16} />
            {t('common.logout')}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

export function SuspendedPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <main className="pt-safe pb-safe relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-ink">
      <SeoHead title={`${t('auth.suspendedTitle')} | Hubli Patidar Connect`} noindex />
      <BrandWaves />
      <Card elevated className="relative z-10 w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-alt">
            <Icon icon={ShieldAlert} size={24} className="text-error dark:text-magenta" />
          </div>
          <Badge variant="error" className="mx-auto">
            SUSPENDED
          </Badge>
          <CardTitle className="mt-3">{t('auth.suspendedTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm text-muted">{t('auth.suspendedBody')}</p>
          <Button
            variant="outline"
            onClick={() => {
              void logout().then(() => {
                navigate('/login', { replace: true });
              });
            }}
          >
            <Icon icon={LogOut} size={16} />
            {t('common.logout')}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

const changePasswordSchema = z
  .object({
    password: z.string().min(8, { error: 'invalidPassword' }),
    confirmPassword: z.string().min(8),
  })
  .refine((val) => val.password === val.confirmPassword, {
    path: ['confirmPassword'],
    error: 'passwordMismatch',
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export function ChangePasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { refreshProfile, logout } = useAuth();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ChangePasswordValues) => {
    setServerError(null);
    const { error: updateErr } = await supabase.auth.updateUser({ password: values.password });
    if (updateErr) {
      setServerError(updateErr.message);
      return;
    }

    const { error: rpcErr } = await supabase.rpc('complete_password_change');
    if (rpcErr) {
      setServerError(rpcErr.message);
      return;
    }

    await refreshProfile();
    toast({ title: t('auth.passwordUpdated'), variant: 'success' });
    navigate('/app', { replace: true });
  };

  return (
    <main className="pt-safe pb-safe relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-ink">
      <SeoHead title={`${t('auth.changePasswordTitle')} | Hubli Patidar Connect`} noindex />
      <BrandWaves />
      <Card elevated className="relative z-10 w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-alt">
            <Icon icon={LockKeyhole} size={22} className="text-magenta" />
          </div>
          <CardTitle>{t('auth.changePasswordTitle')}</CardTitle>
          <p className="mt-1 text-sm text-muted">{t('auth.changePasswordSubtitle')}</p>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              void handleSubmit(onSubmit)(e);
            }}
            className="space-y-4"
            noValidate
          >
            <Input
              type="password"
              label={t('auth.newPasswordLabel')}
              error={errors.password ? t('auth.invalidPassword') : undefined}
              {...register('password')}
            />
            <Input
              type="password"
              label={t('auth.confirmPasswordLabel')}
              error={errors.confirmPassword ? t('auth.passwordMismatch') : undefined}
              {...register('confirmPassword')}
            />

            {serverError ? (
              <div
                role="alert"
                className="rounded-button border border-error bg-surface-alt px-3.5 py-2.5 text-sm font-medium text-ink"
              >
                {serverError}
              </div>
            ) : null}

            <div className="flex flex-col gap-2">
              <Button type="submit" loading={isSubmitting} className="w-full">
                {t('auth.updatePasswordButton')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  void logout().then(() => {
                    navigate('/login', { replace: true });
                  });
                }}
              >
                {t('common.logout')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
