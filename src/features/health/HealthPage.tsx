import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { BrandWaves } from '@/components/BrandWaves';
import { Icon } from '@/components/Icon';
import { PreferencesBar } from '@/components/PreferencesBar';
import { SeoHead } from '@/components/SeoHead';
import { Badge, Button, Card, CardContent } from '@/components/ui';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface HealthCheckResult {
  connected: boolean;
  latencyMs: number;
  rowStatus: string | null;
  checkedAt: string | null;
  errorMessage: string | null;
}

async function runHealthCheck(): Promise<HealthCheckResult> {
  if (!isSupabaseConfigured()) {
    return {
      connected: false,
      latencyMs: 0,
      rowStatus: null,
      checkedAt: null,
      errorMessage: 'VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set.',
    };
  }

  const startedAt = performance.now();
  const { data, error } = await supabase
    .from('health_check')
    .select('id, status, checked_at')
    .limit(1)
    .maybeSingle();
  const latencyMs = Math.round(performance.now() - startedAt);

  if (error) {
    return {
      connected: false,
      latencyMs,
      rowStatus: null,
      checkedAt: null,
      errorMessage: error.message,
    };
  }

  return {
    connected: true,
    latencyMs,
    rowStatus: data?.status ?? 'connected (no rows)',
    checkedAt: data?.checked_at ?? null,
    errorMessage: null,
  };
}

export function HealthPage() {
  const { t } = useTranslation();
  const configured = isSupabaseConfigured();

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['system', 'health-check'],
    queryFn: runHealthCheck,
    retry: false,
    staleTime: 0,
  });

  const configuredUrl = import.meta.env.VITE_SUPABASE_URL ?? 'Not configured';

  return (
    <main className="pt-safe pb-safe relative flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-12 text-ink">
      <SeoHead title={`${t('health.title')} | Hubli Patidar Connect`} noindex />
      <BrandWaves />

      <div className="relative z-10 w-full max-w-lg space-y-3">
        <div className="flex justify-end">
          <PreferencesBar compact />
        </div>

        <Card elevated>
          <CardContent className="p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <BrandLogo variant="horizontal" className="h-12 w-auto" />
              <Badge variant="neutral">DEV ONLY</Badge>
            </div>

            <h1 className="text-2xl font-bold text-ink">{t('health.title')}</h1>
            <p className="mt-1 text-sm text-muted">{t('health.subtitle')}</p>

            <div className="mt-6 rounded-tile border border-border bg-bg p-4">
              {!configured ? (
                <div className="flex items-start gap-3">
                  <Icon
                    icon={AlertCircle}
                    className="mt-0.5 text-error dark:text-magenta"
                    size={22}
                  />
                  <div>
                    <p className="font-semibold text-ink">{t('health.statusMissingEnv')}</p>
                    <p className="mt-1 text-sm text-muted">{data?.errorMessage}</p>
                  </div>
                </div>
              ) : isFetching && !data ? (
                <p className="text-sm font-medium text-muted">{t('health.checking')}</p>
              ) : data?.connected ? (
                <div className="flex items-start gap-3">
                  <Icon icon={CheckCircle2} className="mt-0.5 text-success" size={22} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{t('health.statusConnected')}</p>
                    <dl className="mt-3 space-y-1.5 text-sm">
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted">{t('health.projectUrlLabel')}</dt>
                        <dd className="truncate font-mono text-xs text-ink">{configuredUrl}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted">{t('health.dbStatusLabel')}</dt>
                        <dd className="font-semibold text-ink">{data.rowStatus}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted">{t('health.latencyLabel')}</dt>
                        <dd className="font-medium text-ink">{data.latencyMs} ms</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <Icon
                    icon={AlertCircle}
                    className="mt-0.5 text-error dark:text-magenta"
                    size={22}
                  />
                  <div>
                    <p className="font-semibold text-ink">{t('health.statusError')}</p>
                    <p className="mt-1 text-sm font-medium text-ink">{data?.errorMessage}</p>
                    <p className="mt-2 text-xs text-muted">{t('health.hintPushMigration')}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="primary"
                onClick={() => {
                  void refetch();
                }}
                disabled={isFetching}
              >
                <Icon
                  icon={RefreshCw}
                  size={16}
                  className={isFetching ? 'animate-spin' : undefined}
                />
                {t('health.recheck')}
              </Button>

              <Button asChild variant="outline">
                <Link to="/">{t('common.backHome')}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
