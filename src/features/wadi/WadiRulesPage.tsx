import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardSkeleton,
  CardTitle,
  Dialog,
  EmptyState,
  ErrorState,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { getLocalizedTriple } from '@/lib/communityData';
import { triggerPublicSiteRebuild } from '@/lib/deployHook';
import { renderSafeMarkdownHtml } from '@/lib/sanitizeHtml';
import { supabase } from '@/lib/supabase';

export function WadiRulesPage() {
  const { t, i18n } = useTranslation();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';

  const [editOpen, setEditOpen] = useState(false);
  const [bodyEn, setBodyEn] = useState('');
  const [bodyGu, setBodyGu] = useState('');
  const [bodyHi, setBodyHi] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['page-wadi-rules'],
    queryFn: async () => {
      const { data: row, error: err } = await supabase
        .from('pages')
        .select('*')
        .eq('slug', 'wadi-rules')
        .maybeSingle();
      if (err) throw err;
      return row;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { error: updErr } = await supabase.from('pages').upsert({
        slug: 'wadi-rules',
        title_en: data?.title_en ?? 'Samaj Wadi Rules & Booking Guidelines',
        title_gu: data?.title_gu ?? 'સમાજ વાડી નિયમો અને બુકિંગ માર્ગદર્શિકા',
        title_hi: data?.title_hi ?? 'समाज वाडी नियम और बुकिंग दिशानिर्देश',
        body_en: bodyEn,
        body_gu: bodyGu || bodyEn,
        body_hi: bodyHi || bodyEn,
        is_public: true,
        updated_by: user?.id ?? null,
      });
      if (updErr) throw updErr;
      await triggerPublicSiteRebuild();
    },
    onSuccess: async () => {
      setEditOpen(false);
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['page-wadi-rules'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const title = data
    ? getLocalizedTriple(data.title_en, data.title_gu, data.title_hi, i18n.language)
    : t('wadi.rulesTitle');
  const safeHtml = data
    ? renderSafeMarkdownHtml(
        getLocalizedTriple(data.body_en, data.body_gu, data.body_hi, i18n.language),
      )
    : '';

  return (
    <PageTransition className="mx-auto max-w-3xl space-y-6">
      <SeoHead title={`${t('wadi.rulesTitle')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/app/wadi"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-magenta"
        >
          <Icon icon={ArrowLeft} size={16} />
          {t('wadi.title')}
        </Link>
        {isStaff && data ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setBodyEn(data.body_en);
              setBodyGu(data.body_gu);
              setBodyHi(data.body_hi);
              setEditOpen(true);
            }}
          >
            <Icon icon={Pencil} size={14} />
            Edit
          </Button>
        ) : null}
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
      ) : !data ? (
        <EmptyState title={t('wadi.rulesTitle')} />
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Icon icon={BookOpen} size={20} className="text-magenta" />
              <CardTitle>{title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
          </CardContent>
        </Card>
      )}

      <Dialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title={t('wadi.rulesTitle')}
        className="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-3"
        >
          <label className="block space-y-1 text-xs font-medium text-ink">
            <span>English Markdown</span>
            <textarea
              rows={4}
              value={bodyEn}
              onChange={(e) => {
                setBodyEn(e.target.value);
              }}
              className="w-full rounded-button border border-border bg-surface p-2 text-xs text-ink"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-ink">
            <span>Gujarati Markdown</span>
            <textarea
              rows={4}
              value={bodyGu}
              onChange={(e) => {
                setBodyGu(e.target.value);
              }}
              className="w-full rounded-button border border-border bg-surface p-2 text-xs text-ink"
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-ink">
            <span>Hindi Markdown</span>
            <textarea
              rows={4}
              value={bodyHi}
              onChange={(e) => {
                setBodyHi(e.target.value);
              }}
              className="w-full rounded-button border border-border bg-surface p-2 text-xs text-ink"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditOpen(false);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Dialog>
    </PageTransition>
  );
}
