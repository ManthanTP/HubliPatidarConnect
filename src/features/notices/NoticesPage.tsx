import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Eye, MessageCircle, Pin, Plus, Trash2 } from 'lucide-react';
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
import { getLocalizedTriple } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';
import { buildWhatsAppShareUrl, formatNoticeShareText } from '@/lib/whatsappShare';

const PAGE_SIZE = 20;

interface ReadStatsMap {
  [noticeId: string]: { totalReads: number; totalMembers: number; percent: number };
}

export function NoticesPage() {
  const { t, i18n } = useTranslation();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';
  const [createOpen, setCreateOpen] = useState(false);
  const [titleEn, setTitleEn] = useState('');
  const [titleGu, setTitleGu] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyGu, setBodyGu] = useState('');
  const [bodyHi, setBodyHi] = useState('');
  const [pinned, setPinned] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [statsById, setStatsById] = useState<ReadStatsMap>({});

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['notices-list'],
      initialPageParam: null as string | null,
      queryFn: async ({ pageParam }) => {
        let query = supabase
          .from('notices')
          .select('*')
          .order('pinned', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE + 1);

        if (pageParam) {
          query = query.lt('created_at', pageParam);
        }

        const { data: rows, error: err } = await query;
        if (err) throw err;

        const hasMore = rows.length > PAGE_SIZE;
        const pageRows = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
        const nowMs = Date.now();
        const visibleRows = pageRows.filter(
          (n) => !n.expires_at || new Date(n.expires_at).getTime() > nowMs || isStaff,
        );

        // Mark unread visible notices as read for current user
        if (user?.id && visibleRows.length > 0) {
          const upserts = visibleRows.map((n) => ({
            notice_id: n.id,
            profile_id: user.id,
          }));
          await supabase
            .from('notice_reads')
            .upsert(upserts, { onConflict: 'notice_id,profile_id' });
        }

        return {
          items: visibleRows,
          nextCursor: hasMore ? (pageRows[pageRows.length - 1]?.created_at ?? null) : null,
        };
      },
      getNextPageParam: (last) => last.nextCursor,
    });

  const loadStatsForNotice = async (noticeId: string) => {
    const { data: statsRows, error: statsErr } = await supabase.rpc('get_notice_read_stats', {
      p_notice_id: noticeId,
    });
    if (statsErr) {
      toast({ title: t('common.errorTitle'), description: statsErr.message, variant: 'error' });
      return;
    }
    const row = statsRows[0];
    if (row) {
      setStatsById((prev) => ({
        ...prev,
        [noticeId]: {
          totalReads: row.total_reads,
          totalMembers: row.total_approved_members,
          percent: row.read_percent,
        },
      }));
    }
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!titleEn.trim() || !bodyEn.trim()) {
        throw new Error('Title and body are required');
      }
      const { error: insErr } = await supabase.from('notices').insert({
        title_en: titleEn.trim(),
        title_gu: titleGu.trim() || titleEn.trim(),
        title_hi: titleHi.trim() || titleEn.trim(),
        body_en: bodyEn.trim(),
        body_gu: bodyGu.trim() || bodyEn.trim(),
        body_hi: bodyHi.trim() || bodyEn.trim(),
        pinned,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        created_by: user?.id ?? null,
      });
      if (insErr) throw insErr;
    },
    onSuccess: async () => {
      setCreateOpen(false);
      setTitleEn('');
      setTitleGu('');
      setTitleHi('');
      setBodyEn('');
      setBodyGu('');
      setBodyHi('');
      setPinned(false);
      setExpiresAt('');
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['notices-list'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (noticeId: string) => {
      const { error: delErr } = await supabase.from('notices').delete().eq('id', noticeId);
      if (delErr) throw delErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notices-list'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const notices = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('notices.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon icon={Bell} size={22} className="text-magenta" />
          <h1 className="text-2xl font-bold text-ink">{t('notices.title')}</h1>
        </div>
        {isStaff ? (
          <Button
            size="sm"
            onClick={() => {
              setCreateOpen(true);
            }}
          >
            <Icon icon={Plus} size={15} />
            {t('notices.addNotice')}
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
      ) : notices.length === 0 ? (
        <EmptyState title={t('notices.noNotices')} />
      ) : (
        <>
          <div className="space-y-3">
            {notices.map((notice) => {
              const title = getLocalizedTriple(
                notice.title_en,
                notice.title_gu,
                notice.title_hi,
                i18n.language,
              );
              const body = getLocalizedTriple(
                notice.body_en,
                notice.body_gu,
                notice.body_hi,
                i18n.language,
              );
              const stats = statsById[notice.id];
              return (
                <Card key={notice.id} elevated={notice.pinned}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {notice.pinned ? (
                            <Badge variant="magenta">
                              <Icon icon={Pin} size={12} />
                              {t('notices.pinned')}
                            </Badge>
                          ) : null}
                          <span className="text-xs text-muted">
                            {new Date(notice.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h2 className="text-lg font-bold text-ink">{title}</h2>
                      </div>

                      {isStaff ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              void loadStatsForNotice(notice.id);
                            }}
                          >
                            <Icon icon={Eye} size={14} />
                            {stats
                              ? t('notices.readCount', {
                                  reads: stats.totalReads,
                                  total: stats.totalMembers,
                                  percent: stats.percent,
                                })
                              : 'Stats'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label="Delete notice"
                            onClick={() => {
                              deleteMutation.mutate(notice.id);
                            }}
                          >
                            <Icon icon={Trash2} size={14} />
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{body}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-medium text-muted">
                        {t('notices.markRead')}
                      </span>
                      <a
                        href={buildWhatsAppShareUrl(formatNoticeShareText(title, body))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-success hover:underline"
                      >
                        <Icon icon={MessageCircle} size={14} />
                        {t('events.shareWhatsapp')}
                      </a>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {hasNextPage ? (
            <div className="flex justify-center">
              <Button
                variant="outline"
                loading={isFetchingNextPage}
                onClick={() => {
                  void fetchNextPage();
                }}
              >
                {t('directory.loadMore')}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <Dialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t('notices.addNotice')}
        className="max-h-[90vh] max-w-lg overflow-y-auto"
      >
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
            label="Body (EN)"
            value={bodyEn}
            onChange={(e) => {
              setBodyEn(e.target.value);
            }}
            required
          />
          <Input
            label="Body (GU)"
            value={bodyGu}
            onChange={(e) => {
              setBodyGu(e.target.value);
            }}
          />
          <Input
            label="Body (HI)"
            value={bodyHi}
            onChange={(e) => {
              setBodyHi(e.target.value);
            }}
          />
          <Input
            type="datetime-local"
            label="Expires At (optional)"
            value={expiresAt}
            onChange={(e) => {
              setExpiresAt(e.target.value);
            }}
          />
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => {
                setPinned(e.target.checked);
              }}
              className="h-4 w-4 accent-magenta"
            />
            <span>{t('notices.pinned')}</span>
          </label>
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
