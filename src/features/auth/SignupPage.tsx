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
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { normalizeIndianPhone, phoneToInternalEmail } from '@/lib/phoneAuth';
import { supabase } from '@/lib/supabase';

const signupSchema = z
  .object({
    mode: z.enum(['new', 'join', 'claim']),
    familyName: z.string().trim().optional(),
    familyCode: z.string().trim().optional(),
    fullName: z.string().trim().optional(),
    fullNameLocal: z.string().trim().optional(),
    phone: z
      .string()
      .trim()
      .refine((v) => normalizeIndianPhone(v) !== null, { error: 'invalidPhone' }),
    email: z.email().optional().or(z.literal('')),
    gender: z.enum(['male', 'female', 'other']).optional(),
    password: z.string().min(8, { error: 'invalidPassword' }),
  })
  .superRefine((val, ctx) => {
    if (val.mode !== 'claim' && (!val.fullName || val.fullName.trim().length < 2)) {
      ctx.addIssue({
        code: 'custom',
        path: ['fullName'],
        message: 'invalidFullName',
      });
    }
    if (val.mode === 'new' && (!val.familyName || val.familyName.trim().length < 2)) {
      ctx.addIssue({
        code: 'custom',
        path: ['familyName'],
        message: 'invalidFamilyName',
      });
    }
    if (
      val.mode === 'join' &&
      (!val.familyCode || !/^HPC-[A-Z0-9]{4,8}$/i.test(val.familyCode.trim()))
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['familyCode'],
        message: 'invalidFamilyCode',
      });
    }
  });

type SignupFormValues = z.infer<typeof signupSchema>;

export function SignupPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const [mode, setMode] = useState<'new' | 'join' | 'claim'>('new');
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      mode: 'new',
      familyName: '',
      familyCode: '',
      fullName: '',
      fullNameLocal: '',
      phone: '',
      email: '',
      gender: 'male',
      password: '',
    },
  });

  const handleModeChange = (nextMode: string) => {
    const resolved = nextMode === 'join' ? 'join' : nextMode === 'claim' ? 'claim' : 'new';
    setMode(resolved);
    setValue('mode', resolved);
    setServerError(null);
  };

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null);
    const trimmedEmail = values.email?.trim() ?? '';
    const authEmail =
      trimmedEmail.length > 0 ? trimmedEmail.toLowerCase() : phoneToInternalEmail(values.phone);

    if (!authEmail) {
      setServerError(t('auth.invalidPhone'));
      return;
    }

    // Create auth user if not already signed in from an earlier retry
    if (!user) {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: authEmail,
        password: values.password,
      });

      if (signUpError) {
        setServerError(signUpError.message);
        return;
      }

      if (!signUpData.session) {
        setServerError(
          'Signup succeeded, but no active session was returned. Ensure email confirmation is disabled in Supabase Auth.',
        );
        return;
      }
    }

    if (values.mode === 'new') {
      const { error: rpcError } = await supabase.rpc('create_family_signup', {
        p_family_name: values.familyName?.trim() ?? '',
        p_full_name: values.fullName?.trim() ?? '',
        p_phone: values.phone.trim(),
        p_email: trimmedEmail.length > 0 ? trimmedEmail : undefined,
        p_full_name_local: values.fullNameLocal?.trim() || undefined,
        p_gender: values.gender,
      });
      if (rpcError) {
        setServerError(rpcError.message);
        return;
      }
    } else if (values.mode === 'join') {
      const { error: rpcError } = await supabase.rpc('join_family', {
        p_family_code: values.familyCode?.trim().toUpperCase() ?? '',
        p_full_name: values.fullName?.trim() ?? '',
        p_phone: values.phone.trim(),
        p_email: trimmedEmail.length > 0 ? trimmedEmail : undefined,
        p_full_name_local: values.fullNameLocal?.trim() || undefined,
        p_gender: values.gender,
      });
      if (rpcError) {
        setServerError(rpcError.message);
        return;
      }
    } else {
      const { error: rpcError } = await supabase.rpc('claim_imported_person_by_phone', {
        p_phone: values.phone.trim(),
      });
      if (rpcError) {
        setServerError(rpcError.message);
        return;
      }
    }

    await refreshProfile();
    navigate('/pending', { replace: true });
  };

  return (
    <main className="pt-safe pb-safe relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10 text-ink">
      <SeoHead title={`${t('auth.signupTitle')} | Hubli Patidar Connect`} noindex />
      <BrandWaves />

      <div className="relative z-10 w-full max-w-lg space-y-4">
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
            <CardTitle>{t('auth.signupTitle')}</CardTitle>
            <p className="mt-1 text-sm text-muted">{t('auth.signupSubtitle')}</p>
          </CardHeader>

          <CardContent>
            <Tabs value={mode} onValueChange={handleModeChange} className="mb-5">
              <TabsList className="flex-wrap">
                <TabsTrigger value="new">{t('auth.tabNewFamily')}</TabsTrigger>
                <TabsTrigger value="join">{t('auth.tabJoinFamily')}</TabsTrigger>
                <TabsTrigger value="claim">{t('tools.claimButton')}</TabsTrigger>
              </TabsList>
            </Tabs>

            <form
              onSubmit={(e) => {
                void handleSubmit(onSubmit)(e);
              }}
              className="space-y-4"
              noValidate
            >
              {mode === 'new' ? (
                <Input
                  label={t('auth.familyNameLabel')}
                  placeholder={t('auth.familyNamePlaceholder')}
                  error={errors.familyName ? t('auth.invalidFamilyName') : undefined}
                  {...register('familyName')}
                />
              ) : mode === 'join' ? (
                <Input
                  label={t('auth.familyCodeLabel')}
                  placeholder={t('auth.familyCodePlaceholder')}
                  error={errors.familyCode ? t('auth.invalidFamilyCode') : undefined}
                  {...register('familyCode')}
                />
              ) : null}

              {mode !== 'claim' ? (
                <>
                  <Input
                    label={t('auth.fullNameLabel')}
                    placeholder={t('auth.fullNamePlaceholder')}
                    error={errors.fullName ? t('auth.invalidFullName') : undefined}
                    {...register('fullName')}
                  />

                  <Input
                    label={t('auth.fullNameLocalLabel')}
                    placeholder={t('auth.fullNameLocalPlaceholder')}
                    {...register('fullNameLocal')}
                  />
                </>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  type="tel"
                  label={t('auth.phoneLabel')}
                  placeholder={t('auth.phonePlaceholder')}
                  error={errors.phone ? t('auth.invalidPhone') : undefined}
                  {...register('phone')}
                />

                <div className="space-y-1.5">
                  <label htmlFor="signup-gender" className="block text-sm font-medium text-ink">
                    {t('auth.genderLabel')}
                  </label>
                  <select
                    id="signup-gender"
                    className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta dark:border-muted/60"
                    {...register('gender')}
                  >
                    <option value="male">{t('auth.genderMale')}</option>
                    <option value="female">{t('auth.genderFemale')}</option>
                    <option value="other">{t('auth.genderOther')}</option>
                  </select>
                </div>
              </div>

              <Input
                type="email"
                label={t('auth.emailLabel')}
                placeholder={t('auth.emailPlaceholder')}
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                type="password"
                label={t('auth.passwordLabel')}
                placeholder={t('auth.passwordPlaceholder')}
                autoComplete="new-password"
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
                {t('auth.submitSignup')}
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted">
              {t('auth.alreadyHaveAccount')}{' '}
              <Link to="/login" className="font-semibold text-magenta hover:underline">
                {t('auth.signInLink')}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
