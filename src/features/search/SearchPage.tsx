import { useQuery } from '@tanstack/react-query';
import { Building2, Search, User, Users } from 'lucide-react';
import { useState } from 'react';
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
  Input,
  PageTransition,
} from '@/components/ui';
import { supabase } from '@/lib/supabase';

function targetRoute(entityType: string, entityId: string): string {
  if (entityType === 'person') return `/app/members/${entityId}`;
  if (entityType === 'group') return `/app/groups/${entityId}`;
  return '/app/businesses';
}

function entityIcon(entityType: string) {
  if (entityType === 'person') return User;
  if (entityType === 'firm') return Building2;
  return Users;
}

export function SearchPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const trimmed = query.trim();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['global-search', trimmed],
    enabled: trimmed.length >= 2,
    queryFn: async () => {
      const { data: rows, error: rpcErr } = await supabase.rpc('search_all', {
        p_query: trimmed,
        p_limit: 30,
      });
      if (rpcErr) throw rpcErr;
      return rows;
    },
  });

  return (
    <PageTransition className="mx-auto max-w-3xl space-y-6">
      <SeoHead title={`${t('search.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex items-center gap-2">
        <Icon icon={Search} size={22} className="text-magenta" />
        <h1 className="text-2xl font-bold text-ink">{t('search.title')}</h1>
      </div>

      <Card>
        <CardContent className="p-4">
          <Input
            label={t('nav.search')}
            placeholder={t('search.placeholder')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
            autoFocus
          />
        </CardContent>
      </Card>

      {trimmed.length < 2 ? (
        <EmptyState title={t('search.emptyTitle')} description={t('search.emptyDesc')} />
      ) : isLoading ? (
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
        <EmptyState title={t('directory.emptyTitle')} description={t('directory.emptyDesc')} />
      ) : (
        <div className="space-y-2.5">
          {data.map((hit) => (
            <Link
              key={`${hit.entity_type}-${hit.entity_id}`}
              to={targetRoute(hit.entity_type, hit.entity_id)}
              className="block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta"
            >
              <Card className="transition-colors hover:border-magenta">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-button bg-surface-alt p-2 text-brand dark:text-magenta">
                      <Icon icon={entityIcon(hit.entity_type)} size={18} />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">{hit.title}</p>
                      {hit.subtitle ? <p className="text-xs text-muted">{hit.subtitle}</p> : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {hit.meta ? <Badge variant="neutral">{hit.meta}</Badge> : null}
                    <Badge variant="brand">{hit.entity_type}</Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
