import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardSkeleton,
  CardTitle,
  Dialog,
  ErrorState,
  Input,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { cn } from '@/lib/cn';
import { getTelHref, getWhatsAppHref } from '@/lib/communityData';
import type { Database } from '@/lib/database.types';
import { downloadIcsFile } from '@/lib/ics';
import { supabase } from '@/lib/supabase';
import { buildWhatsAppShareUrl, formatWadiDateShareText } from '@/lib/whatsappShare';

type WadiStatus = Database['public']['Enums']['wadi_status'];

function formatMonthStart(year: number, monthIndex: number): string {
  return `${String(year)}-${String(monthIndex + 1).padStart(2, '0')}-01`;
}

function formatDateIso(year: number, monthIndex: number, day: number): string {
  return `${String(year)}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function WadiCalendarPage() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<WadiStatus>('free');
  const [editReason, setEditReason] = useState('');

  const monthStart = formatMonthStart(viewYear, viewMonth);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthEnd = formatDateIso(viewYear, viewMonth, daysInMonth);
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['wadi-calendar', viewYear, viewMonth],
    queryFn: async () => {
      const [{ data: dates, error: dErr }, { data: settings }] = await Promise.all([
        supabase
          .from('wadi_dates')
          .select('date, status, reason, event_name')
          .gte('date', monthStart)
          .lte('date', monthEnd),
        supabase
          .from('app_settings')
          .select('key, value')
          .in('key', ['wadi_manager_name', 'wadi_manager_phone', 'wadi_address']),
      ]);
      if (dErr) throw dErr;
      const settingsMap = new Map<string, string>();
      for (const s of settings ?? []) {
        if (typeof s.value === 'string') settingsMap.set(s.key, s.value);
      }
      return {
        datesMap: new Map(dates.map((row) => [row.date, row])),
        managerName: settingsMap.get('wadi_manager_name') || 'Samaj Wadi Office',
        managerPhone: settingsMap.get('wadi_manager_phone') || '',
        wadiAddress: settingsMap.get('wadi_address') || 'Hubli Patidar Samaj Wadi',
      };
    },
  });

  const saveDateMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDate) return;
      const { error: upsertErr } = await supabase.from('wadi_dates').upsert({
        date: selectedDate,
        status: editStatus,
        reason: editReason.trim() || null,
        updated_by: user?.id ?? null,
      });
      if (upsertErr) throw upsertErr;
    },
    onSuccess: async () => {
      setSelectedDate(null);
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['wadi-calendar', viewYear, viewMonth] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const selectedEntry = selectedDate ? data?.datesMap.get(selectedDate) : undefined;

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('wadi.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon icon={Calendar} size={22} className="text-magenta" />
          <h1 className="text-2xl font-bold text-ink">{t('wadi.title')}</h1>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link to="/app/wadi/rules">
            <Icon icon={BookOpen} size={15} />
            {t('wadi.rulesTitle')}
          </Link>
        </Button>
      </div>

      {/* Wadi Manager Contact Banner (PRD F4) */}
      <Card elevated>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-ink">
              {t('wadi.contactBanner')}: {data?.managerName ?? 'Samaj Wadi Office'}
              {data?.managerPhone ? ` (${data.managerPhone})` : ''}
            </p>
            <p className="text-xs text-muted">{t('wadi.noBookingNote')}</p>
          </div>
          {data?.managerPhone ? (
            <div className="flex flex-wrap gap-2">
              <a
                href={getTelHref(data.managerPhone)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-button bg-btn-primary px-3.5 py-2 text-xs font-semibold text-on-brand hover:bg-magenta"
              >
                <Icon icon={Phone} size={14} />
                {t('directory.call')}
              </a>
              <a
                href={getWhatsAppHref(data.managerPhone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-button border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-alt"
              >
                <Icon icon={MessageCircle} size={14} className="text-success" />
                {t('directory.whatsapp')}
              </a>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 rounded-chip border border-success bg-surface px-3 py-1 text-ink">
          <span className="h-2.5 w-2.5 rounded-full bg-success" />
          {t('wadi.free')}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-chip bg-brand px-3 py-1 text-on-brand">
          {t('wadi.booked')}
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-chip border border-muted px-3 py-1 text-ink"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, transparent, transparent 4px, rgba(107,83,94,0.22) 4px, rgba(107,83,94,0.22) 8px)',
          }}
        >
          {t('wadi.unavailable')}
        </span>
      </div>

      {isLoading ? (
        <CardSkeleton />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : t('common.errorTitle')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Button
                size="sm"
                variant="outline"
                aria-label="Previous month"
                onClick={() => {
                  shiftMonth(-1);
                }}
              >
                <Icon icon={ChevronLeft} size={16} />
              </Button>
              <CardTitle>{monthLabel}</CardTitle>
              <Button
                size="sm"
                variant="outline"
                aria-label="Next month"
                onClick={() => {
                  shiftMonth(1);
                }}
              >
                <Icon icon={ChevronRight} size={16} />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-muted">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstWeekday }).map((_, idx) => (
                <div key={`pad-${String(idx)}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const iso = formatDateIso(viewYear, viewMonth, day);
                const row = data?.datesMap.get(iso);
                const status: WadiStatus = row?.status ?? 'free';

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      setSelectedDate(iso);
                      setEditStatus(status);
                      setEditReason(row?.reason ?? row?.event_name ?? '');
                    }}
                    style={
                      status === 'unavailable'
                        ? {
                            backgroundImage:
                              'repeating-linear-gradient(135deg, transparent, transparent 5px, rgba(107,83,94,0.22) 5px, rgba(107,83,94,0.22) 10px)',
                          }
                        : undefined
                    }
                    className={cn(
                      'flex min-h-[54px] flex-col items-center justify-center rounded-button border p-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta',
                      status === 'free' &&
                        'border-success/50 bg-surface text-ink hover:border-success',
                      status === 'booked' && 'border-brand bg-brand text-on-brand',
                      status === 'unavailable' && 'border-muted bg-surface-alt text-ink',
                    )}
                  >
                    <span>{day}</span>
                    {status !== 'free' ? (
                      <span className="max-w-full truncate text-[9px] opacity-90">
                        {status === 'booked' ? t('wadi.booked') : t('wadi.unavailable')}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={Boolean(selectedDate)}
        onOpenChange={(open) => {
          if (!open) setSelectedDate(null);
        }}
        title={selectedDate ?? ''}
      >
        {selectedDate ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  selectedEntry?.status === 'booked'
                    ? 'brand'
                    : selectedEntry?.status === 'unavailable'
                      ? 'neutral'
                      : 'success'
                }
              >
                {selectedEntry?.status ?? 'free'}
              </Badge>
              {selectedEntry?.reason ? (
                <span className="text-sm text-ink">{selectedEntry.reason}</span>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  downloadIcsFile(`wadi-${selectedDate}`, {
                    uid: `wadi-${selectedDate}`,
                    title: selectedEntry?.reason
                      ? `Samaj Wadi: ${selectedEntry.reason}`
                      : `Samaj Wadi Date (${selectedEntry?.status ?? 'free'})`,
                    location: data?.wadiAddress ?? 'Hubli Patidar Samaj Wadi',
                    startsAt: new Date(`${selectedDate}T09:00:00`),
                    allDay: true,
                  });
                }}
              >
                <Icon icon={CalendarPlus} size={15} />
                {t('events.addToCalendar')}
              </Button>
              <a
                href={buildWhatsAppShareUrl(
                  formatWadiDateShareText(selectedDate, selectedEntry?.status ?? 'free'),
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-button border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-alt"
              >
                <Icon icon={MessageCircle} size={14} className="text-success" />
                {t('events.shareWhatsapp')}
              </a>
            </div>

            {isStaff ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveDateMutation.mutate();
                }}
                className="space-y-3 border-t border-border pt-4"
              >
                <div className="space-y-1">
                  <label
                    htmlFor="wadi-status-select"
                    className="block text-sm font-medium text-ink"
                  >
                    {t('admin.statusLabel')}
                  </label>
                  <select
                    id="wadi-status-select"
                    value={editStatus}
                    onChange={(e) => {
                      setEditStatus(e.target.value as WadiStatus);
                    }}
                    className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
                  >
                    <option value="free">{t('wadi.free')}</option>
                    <option value="booked">{t('wadi.booked')}</option>
                    <option value="unavailable">{t('wadi.unavailable')}</option>
                  </select>
                </div>

                <Input
                  label={t('wadi.reasonLabel')}
                  value={editReason}
                  onChange={(e) => {
                    setEditReason(e.target.value);
                  }}
                />

                <Button type="submit" loading={saveDateMutation.isPending}>
                  {t('wadi.saveDate')}
                </Button>
              </form>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </PageTransition>
  );
}
