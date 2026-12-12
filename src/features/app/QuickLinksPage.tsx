import { Browser } from '@capacitor/browser';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Link2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardSkeleton,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { isNativeApp } from '@/lib/capacitor';
import { getLocalizedTriple } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

export function QuickLinksPage() {
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';
  const [createOpen, setCreateOpen] = useState(false);
  const [titleEn, setTitleEn] = useState('');
  const [titleGu, setTitleGu] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Samaj');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['quick-links'],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase
        .from('quick_links')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (err) throw err;
      return rows;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!titleEn.trim() || !url.trim().startsWith('http')) {
        throw new Error('Title and valid http(s) URL are required');
      }
      const { error: insErr } = await supabase.from('quick_links').insert({
        title_en: titleEn.trim(),
        title_gu: titleGu.trim() || titleEn.trim(),
        title_hi: titleHi.trim() || titleEn.trim(),
        url: url.trim(),
        category: category.trim() || 'general',
        sort_order: (data?.length ?? 0) + 1,
      });
      if (insErr) throw insErr;
    },
    onSuccess: async () => {
      setCreateOpen(false);
      setTitleEn('');
      setTitleGu('');
      setTitleHi('');
      setUrl('');
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['quick-links'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (linkId: string) => {
      const { error: delErr } = await supabase.from('quick_links').delete().eq('id', linkId);
      if (delErr) throw delErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['quick-links'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const openExternal = (targetUrl: string) => {
    if (isNativeApp()) {
      void Browser.open({ url: targetUrl });
    } else {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('links.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon icon={Link2} size={22} className="text-magenta" />
          <h1 className="text-2xl font-bold text-ink">{t('links.title')}</h1>
        </div>
        {isStaff ? (
          <Button
            size="sm"
            onClick={() => {
              setCreateOpen(true);
            }}
          >
            <Icon icon={Plus} size={15} />
            {t('links.addLink')}
          </Button>
        ) : null}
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
        <EmptyState title={t('links.noLinks')} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((link) => {
            const label = getLocalizedTriple(
              link.title_en,
              link.title_gu,
              link.title_hi,
              i18n.language,
            );
            return (
              <Card key={link.id}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => {
                      openExternal(link.url);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta"
                  >
                    <div className="rounded-button bg-surface-alt p-2.5 text-brand dark:text-magenta">
                      <Icon icon={ExternalLink} size={17} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-semibold text-ink">{label}</p>
                      <Badge variant="neutral">{link.category}</Badge>
                    </div>
                  </button>
                  {isStaff ? (
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label="Delete link"
                      onClick={() => {
                        deleteMutation.mutate(link.id);
                      }}
                    >
                      <Icon icon={Trash2} size={14} />
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen} title={t('links.addLink')}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-3"
        >
          <Input
            label="Title (EN)"
            value={titleEn}
            onChange={(e) => {
              setTitleEn(e.target.value);
            }}
            required
          />
          <Input
            label="Title (GU)"
            value={titleGu}
            onChange={(e) => {
              setTitleGu(e.target.value);
            }}
          />
          <Input
            label="Title (HI)"
            value={titleHi}
            onChange={(e) => {
              setTitleHi(e.target.value);
            }}
          />
          <Input
            label={t('links.urlLabel')}
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
            }}
            required
          />
          <Input
            label={t('links.categoryLabel')}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
            }}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCreateOpen(false);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Dialog>
    </PageTransition>
  );
}
