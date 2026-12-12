import { useQuery } from '@tanstack/react-query';
import { Droplet, Phone, ShieldAlert, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardSkeleton,
  EmptyState,
  ErrorState,
  PageTransition,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { getLocalizedName, getTelHref } from '@/lib/communityData';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type EmergencyRow = Database['public']['Tables']['emergency_contacts']['Row'];

function readEmergencyOfflineCache(userId: string | undefined): EmergencyRow[] {
  if (!userId || typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`hpc-emergency-cache:${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as EmergencyRow[]) : [];
  } catch {
    return [];
  }
}

export function EmergencyPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['emergency-contacts', user?.id],
    queryFn: async () => {
      try {
        const { data: rows, error: err } = await supabase
          .from('emergency_contacts')
          .select('*')
          .order('sort_order', { ascending: true });
        if (err) throw err;
        if (user?.id && typeof window !== 'undefined') {
          try {
            localStorage.setItem(`hpc-emergency-cache:${user.id}`, JSON.stringify(rows));
          } catch {
            // Ignore quota errors
          }
        }
        return rows;
      } catch (err) {
        const cached = readEmergencyOfflineCache(user?.id);
        if (cached.length > 0) return cached;
        throw err;
      }
    },
  });

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('emergency.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Icon icon={ShieldAlert} size={22} className="text-magenta" />
            <h1 className="text-2xl font-bold text-ink">{t('emergency.title')}</h1>
          </div>
          <p className="mt-1 text-xs text-muted">{t('emergency.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/app/blood-donors">
              <Icon icon={Droplet} size={15} className="text-magenta" />
              {t('nav.bloodDonors')}
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/app/committee">
              <Icon icon={Users} size={15} />
              {t('nav.committee')}
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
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
        <EmptyState title={t('emergency.emptyTitle')} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((entry) => (
            <Card key={entry.id}>
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="space-y-1">
                  <Badge variant="brand">{entry.category}</Badge>
                  <p className="font-bold text-ink">{getLocalizedName(entry, i18n.language)}</p>
                  {entry.address ? <p className="text-xs text-muted">{entry.address}</p> : null}
                </div>
                <a
                  href={getTelHref(entry.phone)}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-button bg-btn-primary px-3.5 py-2 text-xs font-semibold text-on-brand hover:bg-magenta"
                >
                  <Icon icon={Phone} size={14} />
                  {entry.phone}
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
