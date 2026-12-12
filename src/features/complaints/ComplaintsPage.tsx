import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, MessageSquareWarning, Plus } from 'lucide-react';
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
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type ComplaintType = Database['public']['Enums']['complaint_type'];
const PAGE_SIZE = 20;

export function ComplaintsPage({ defaultNewOpen = false }: { defaultNewOpen?: boolean }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [createOpen, setCreateOpen] = useState(defaultNewOpen);
  const [type, setType] = useState<ComplaintType>('complaint');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['my-complaints', user?.id],
      enabled: Boolean(user?.id),
      initialPageParam: null as string | null,
      queryFn: async ({ pageParam }) => {
        if (!user?.id) return { items: [], nextCursor: null };
        let query = supabase
          .from('complaints')
          .select('*')
          .eq('author_id', user.id)
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE + 1);
        if (pageParam) query = query.lt('created_at', pageParam);

        const { data: rows, error: err } = await query;
        if (err) throw err;
        const hasMore = rows.length > PAGE_SIZE;
        const items = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
        return {
          items,
          nextCursor: hasMore ? (items[items.length - 1]?.created_at ?? null) : null,
        };
      },
      getNextPageParam: (last) => last.nextCursor,
    });

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('Not signed in');
      if (subject.trim().length < 2 || message.trim().length < 5) {
        throw new Error('Subject and message are required');
      }
      const { error: insErr } = await supabase.from('complaints').insert({
        author_id: user.id,
        type,
        subject: subject.trim(),
        message: message.trim(),
        is_anonymous: isAnonymous,
      });
      if (insErr) throw insErr;
    },
    onSuccess: async () => {
      setCreateOpen(false);
      setSubject('');
      setMessage('');
      setIsAnonymous(false);
      toast({ title: t('complaints.submitted'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['my-complaints'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const list = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('complaints.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon icon={MessageSquareWarning} size={22} className="text-magenta" />
          <h1 className="text-2xl font-bold text-ink">{t('complaints.title')}</h1>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setCreateOpen(true);
          }}
        >
          <Icon icon={Plus} size={15} />
          {t('complaints.newTitle')}
        </Button>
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
      ) : list.length === 0 ? (
        <EmptyState title={t('complaints.emptyTitle')} description={t('complaints.emptyDesc')} />
      ) : (
        <>
          <div className="space-y-3">
            {list.map((item) => (
              <Card key={item.id}>
                <CardContent className="space-y-2 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="brand">{item.type}</Badge>
                      <Badge
                        variant={
                          item.status === 'resolved'
                            ? 'success'
                            : item.status === 'in_review'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {item.status}
                      </Badge>
                      {item.is_anonymous ? (
                        <Badge variant="neutral">
                          <Icon icon={Lock} size={11} />
                          Anonymous
                        </Badge>
                      ) : null}
                    </div>
                    <span className="text-xs text-muted">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-ink">{item.subject}</h2>
                  <p className="whitespace-pre-line text-sm text-ink">{item.message}</p>
                  {item.manager_reply ? (
                    <div className="mt-2 rounded-tile border border-border bg-surface-alt p-3 text-sm">
                      <p className="text-xs font-semibold text-magenta">
                        {t('complaints.replyLabel')}:
                      </p>
                      <p className="mt-1 text-ink">{item.manager_reply}</p>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen} title={t('complaints.newTitle')}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMutation.mutate();
          }}
          className="space-y-3"
        >
          <div className="space-y-1">
            <label htmlFor="complaint-type" className="block text-sm font-medium text-ink">
              {t('complaints.type')}
            </label>
            <select
              id="complaint-type"
              value={type}
              onChange={(e) => {
                setType(e.target.value as ComplaintType);
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              <option value="complaint">Complaint</option>
              <option value="feedback">Feedback</option>
              <option value="suggestion">Suggestion</option>
            </select>
          </div>
          <Input
            label={t('complaints.subject')}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
            }}
            required
          />
          <label className="block space-y-1 text-sm font-medium text-ink">
            <span>{t('complaints.message')}</span>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
              }}
              required
              className="w-full rounded-button border border-border bg-surface p-3 text-sm text-ink dark:border-muted/60"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => {
                setIsAnonymous(e.target.checked);
              }}
              className="h-4 w-4 accent-magenta"
            />
            <span>{t('complaints.anonymous')}</span>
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
            <Button type="submit" loading={submitMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Dialog>
    </PageTransition>
  );
}
