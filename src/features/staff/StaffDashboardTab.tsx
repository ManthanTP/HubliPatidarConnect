import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, BarChart3, HardDrive } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardSkeleton,
  CardTitle,
  ErrorState,
} from '@/components/ui';
import { supabase } from '@/lib/supabase';

interface DashboardStatsPayload {
  pending_approvals: number;
  approved_members: number;
  open_complaints: number;
  upcoming_events: number;
  wadi_month_booked: number;
  group_counts: Array<{ group_id: string; name_en: string; count: number }>;
  db_bytes: number;
  storage_bytes: number;
}

const FREE_STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB Supabase free tier

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${String(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function StaffDashboardTab() {
  const { t } = useTranslation();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['staff', 'dashboard-stats'],
    queryFn: async () => {
      const { data: raw, error: rpcErr } = await supabase.rpc('admin_dashboard_stats');
      if (rpcErr) throw rpcErr;
      return raw as unknown as DashboardStatsPayload;
    },
  });

  if (isLoading) return <CardSkeleton />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t('common.errorTitle')}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  if (!data) return null;

  const storagePercent = Math.round((data.storage_bytes / FREE_STORAGE_LIMIT_BYTES) * 1000) / 10;
  const storageHigh = storagePercent >= 70;

  return (
    <div className="space-y-4">
      {storageHigh ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-card border border-gold bg-surface-alt p-4 text-sm font-semibold text-ink"
        >
          <Icon icon={AlertTriangle} size={18} className="shrink-0 text-magenta" />
          <span>
            {t('tools.storageWarning')} ({String(storagePercent)}%)
          </span>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">{t('admin.pendingTab')}</p>
            <p className="mt-1 text-2xl font-bold text-ink">{data.pending_approvals}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">{t('nav.members')}</p>
            <p className="mt-1 text-2xl font-bold text-ink">{data.approved_members}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">{t('complaints.title')}</p>
            <p className="mt-1 text-2xl font-bold text-ink">{data.open_complaints}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">{t('events.upcoming')}</p>
            <p className="mt-1 text-2xl font-bold text-ink">{data.upcoming_events}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted">{t('wadi.booked')}</p>
            <p className="mt-1 text-2xl font-bold text-ink">{data.wadi_month_booked}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <Icon icon={HardDrive} size={14} />
              <span>DB & Storage</span>
            </div>
            <p className="mt-1 text-sm font-bold text-ink">
              DB: {formatBytes(data.db_bytes)} • Media: {formatBytes(data.storage_bytes)} (
              {String(storagePercent)}%)
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Icon icon={BarChart3} size={18} className="text-magenta" />
            <CardTitle>{t('groups.title')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {data.group_counts.map((gc) => (
            <Badge key={gc.group_id} variant="brand">
              {gc.name_en}: {gc.count}
            </Badge>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
