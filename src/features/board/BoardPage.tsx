import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardList, Plus } from 'lucide-react';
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type BoardType = Database['public']['Enums']['board_post_type'];
const PAGE_SIZE = 20;

export function BoardPage({ defaultNewOpen = false }: { defaultNewOpen?: boolean }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'all' | BoardType>('all');
  const [createOpen, setCreateOpen] = useState(defaultNewOpen);
  const [type, setType] = useState<BoardType>('help');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contactNote, setContactNote] = useState('');

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['board-posts', tab],
      initialPageParam: null as string | null,
      queryFn: async ({ pageParam }) => {
        let query = supabase
          .from('board_posts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(PAGE_SIZE + 1);
        if (tab !== 'all') query = query.eq('type', tab);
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

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('Not signed in');
      if (title.trim().length < 2 || description.trim().length < 4) {
        throw new Error('Title and description are required');
      }
      const { error: insErr } = await supabase.from('board_posts').insert({
        author_id: user.id,
        type,
        title: title.trim(),
        description: description.trim(),
        contact_note: contactNote.trim() || null,
      });
      if (insErr) throw insErr;
    },
    onSuccess: async () => {
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setContactNote('');
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['board-posts'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async (postId: string) => {
      const { error: updErr } = await supabase
        .from('board_posts')
        .update({ is_resolved: true })
        .eq('id', postId);
      if (updErr) throw updErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['board-posts'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const posts = data?.pages.flatMap((p) => p.items) ?? [];

  const renderPosts = () => {
    if (isLoading) {
      return (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      );
    }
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
    if (posts.length === 0) {
      return <EmptyState title={t('board.emptyTitle')} description={t('board.emptyDesc')} />;
    }
    return (
      <>
        <div className="space-y-3">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardContent className="space-y-2 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">{t(`board.${post.type}`)}</Badge>
                    <Badge
                      variant={
                        post.status === 'approved'
                          ? 'success'
                          : post.status === 'rejected'
                            ? 'error'
                            : 'warning'
                      }
                    >
                      {post.status}
                    </Badge>
                    {post.is_resolved ? <Badge variant="neutral">Resolved</Badge> : null}
                  </div>
                  <span className="text-xs text-muted">
                    {new Date(post.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="text-base font-bold text-ink">{post.title}</h2>
                <p className="whitespace-pre-line text-sm text-ink">{post.description}</p>
                {post.contact_note ? (
                  <p className="text-xs font-medium text-magenta">{post.contact_note}</p>
                ) : null}
                {post.author_id === user?.id && !post.is_resolved ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      resolveMutation.mutate(post.id);
                    }}
                  >
                    <Icon icon={CheckCircle2} size={14} />
                    {t('board.markResolved')}
                  </Button>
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
    );
  };

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('board.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Icon icon={ClipboardList} size={22} className="text-magenta" />
            <h1 className="text-2xl font-bold text-ink">{t('board.title')}</h1>
          </div>
          <p className="mt-1 text-xs text-muted">{t('board.limitNote')}</p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setCreateOpen(true);
          }}
        >
          <Icon icon={Plus} size={15} />
          {t('board.newPost')}
        </Button>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as 'all' | BoardType);
        }}
      >
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="lost">{t('board.lost')}</TabsTrigger>
          <TabsTrigger value="found">{t('board.found')}</TabsTrigger>
          <TabsTrigger value="help">{t('board.help')}</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="pt-2">
          {renderPosts()}
        </TabsContent>
        <TabsContent value="lost" className="pt-2">
          {renderPosts()}
        </TabsContent>
        <TabsContent value="found" className="pt-2">
          {renderPosts()}
        </TabsContent>
        <TabsContent value="help" className="pt-2">
          {renderPosts()}
        </TabsContent>
      </Tabs>

      <Dialog open={createOpen} onOpenChange={setCreateOpen} title={t('board.newPost')}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-3"
        >
          <div className="space-y-1">
            <label htmlFor="board-type" className="block text-sm font-medium text-ink">
              {t('complaints.type')}
            </label>
            <select
              id="board-type"
              value={type}
              onChange={(e) => {
                setType(e.target.value as BoardType);
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              <option value="help">{t('board.help')}</option>
              <option value="lost">{t('board.lost')}</option>
              <option value="found">{t('board.found')}</option>
            </select>
          </div>
          <Input
            label="Title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
            }}
            required
          />
          <label className="block space-y-1 text-sm font-medium text-ink">
            <span>{t('complaints.message')}</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
              }}
              required
              className="w-full rounded-button border border-border bg-surface p-3 text-sm text-ink dark:border-muted/60"
            />
          </label>
          <Input
            label={t('board.contactNote')}
            value={contactNote}
            onChange={(e) => {
              setContactNote(e.target.value);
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
