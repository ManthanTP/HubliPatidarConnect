import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Cake, HeartHandshake } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Badge,
  Card,
  CardContent,
  CardSkeleton,
  EmptyState,
  ErrorState,
  PageTransition,
} from '@/components/ui';
import { supabase } from '@/lib/supabase';

export function CelebrationsPage() {
  const { t } = useTranslation();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['upcoming-celebrations'],
    queryFn: async () => {
      const { data: rows, error: rpcErr } = await supabase.rpc('get_upcoming_celebrations', {
        p_days: 30,
      });
      if (rpcErr) throw rpcErr;
      return rows;
    },
  });

  return (
    <PageTransition className="mx-auto max-w-3xl space-y-6">
      <SeoHead title={`${t('familyTree.celebrationsTitle')} | Hubli Patidar Connect`} noindex />

      <Link
        to="/app/family"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-magenta"
      >
        <Icon icon={ArrowLeft} size={16} />
        {t('familyTree.title')}
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-ink">{t('familyTree.celebrationsTitle')}</h1>
        <p className="mt-1 text-sm text-muted">{t('familyTree.celebrationsSubtitle')}</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : t('common.errorTitle')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : !data || data.length === 0 ? (
        <EmptyState title={t('familyTree.noCelebrations')} />
      ) : (
        <div className="space-y-2.5">
          {data.map((item) => (
            <Card key={`${item.person_id}-${item.celebration_type}`}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-button bg-surface-alt p-2.5 text-magenta">
                    <Icon
                      icon={item.celebration_type === 'birthday' ? Cake : HeartHandshake}
                      size={18}
                    />
                  </div>
                  <div>
                    <Link
                      to={`/app/family/${item.family_id}`}
                      className="font-semibold text-ink hover:underline"
                    >
                      {item.full_name}
                    </Link>
                    {item.full_name_local ? (
                      <p className="text-xs text-muted">{item.full_name_local}</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={item.celebration_type === 'birthday' ? 'magenta' : 'brand'}>
                    {item.celebration_type === 'birthday'
                      ? t('familyTree.birthdayLabel')
                      : t('familyTree.anniversaryLabel')}
                  </Badge>
                  <Badge variant="neutral">{item.month_day}</Badge>
                  <Badge variant={item.days_until === 0 ? 'warning' : 'neutral'}>
                    {item.days_until === 0
                      ? t('familyTree.today')
                      : t('familyTree.inDays', { count: item.days_until })}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
