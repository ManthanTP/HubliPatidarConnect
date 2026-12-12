import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { BrandLogo } from '@/components/BrandLogo';
import { BrandWaves } from '@/components/BrandWaves';
import { PreferencesBar } from '@/components/PreferencesBar';
import { SeoHead } from '@/components/SeoHead';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { resolveLoginIdentifier } from '@/lib/phoneAuth';
import { supabase } from '@/lib/supabase';

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1)
    .refine((val) => resolveLoginIdentifier(val) !== null, { error: 'invalidIdentifier' }),
  password: z.string().min(8, { error: 'invalidPassword' }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    const email = resolveLoginIdentifier(values.identifier);
    if (!email) {
      setServerError(t('auth.invalidIdentifier'));
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: values.password,
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    await refreshProfile();
    navigate('/app', { replace: true });
  };

  return (
    <main className="pt-safe pb-safe relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-ink">
      <SeoHead title={`${t('auth.loginTitle')} | Hubli Patidar Connect`} noindex />
      <BrandWaves />

      <div className="relative z-10 w-full max-w-md space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="text-xs font-semibold text-magenta hover:underline">
            ← {t('common.backHome')}
          </Link>
          <PreferencesBar compact />
        </div>

        <Card elevated>
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex justify-center">
              <BrandLogo variant="horizontal" className="h-14 w-auto" />
            </div>
            <CardTitle>{t('auth.loginTitle')}</CardTitle>
            <p className="mt-1 text-sm text-muted">{t('auth.loginSubtitle')}</p>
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
                label={t('auth.identifierLabel')}
                placeholder={t('auth.identifierPlaceholder')}
                autoComplete="username"
                error={errors.identifier ? t('auth.invalidIdentifier') : undefined}
                {...register('identifier')}
              />

              <Input
                type="password"
                label={t('auth.passwordLabel')}
                placeholder={t('auth.passwordPlaceholder')}
                autoComplete="current-password"
                error={errors.password ? t('auth.invalidPassword') : undefined}
                {...register('password')}
              />

              {serverError ? (
                <div
                  role="alert"
                  className="rounded-button border border-error bg-surface-alt px-3.5 py-2.5 text-sm font-medium text-ink"
                >
                  {serverError}
                </div>
              ) : null}

              <Button type="submit" loading={isSubmitting} className="w-full">
                {t('auth.signInButton')}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted">
              {t('auth.noAccount')}{' '}
              <Link to="/signup" className="font-semibold text-magenta hover:underline">
                {t('auth.createAccount')}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
