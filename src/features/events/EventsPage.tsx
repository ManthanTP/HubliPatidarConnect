import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Image, MapPin, Plus } from 'lucide-react';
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
import { getLocalizedTriple } from '@/lib/communityData';
import { triggerPublicSiteRebuild } from '@/lib/deployHook';
import { supabase } from '@/lib/supabase';

const PAGE_SIZE = 20;

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const rand = Date.now().toString(36).slice(-4);
  return `${base || 'event'}-${rand}`;
}

export function EventsPage() {
  const { t, i18n } = useTranslation();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [createOpen, setCreateOpen] = useState(false);

  const [titleEn, setTitleEn] = useState('');
  const [titleGu, setTitleGu] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descGu, setDescGu] = useState('');
  const [descHi, setDescHi] = useState('');
  const [venue, setVenue] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [isPublic, setIsPublic] = useState(false);

  const nowIso = new Date().toISOString();

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['events-list', tab],
      initialPageParam: null as string | null,
      queryFn: async ({ pageParam }) => {
        let query = supabase
          .from('events')
          .select(
            'id, slug, title_en, title_gu, title_hi, starts_at, ends_at, venue, cover_url, is_public',
          )
          .limit(PAGE_SIZE + 1);

        if (tab === 'upcoming') {
          query = query.gte('starts_at', nowIso).order('starts_at', { ascending: true });
          if (pageParam) query = query.gt('starts_at', pageParam);
        } else {
          query = query.lt('starts_at', nowIso).order('starts_at', { ascending: false });
          if (pageParam) query = query.lt('starts_at', pageParam);
        }

        const { data: rows, error: err } = await query;
        if (err) throw err;

        const hasMore = rows.length > PAGE_SIZE;
        const items = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
        return {
          items,
          nextCursor: hasMore ? (items[items.length - 1]?.starts_at ?? null) : null,
        };
      },
      getNextPageParam: (last) => last.nextCursor,
    });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!titleEn.trim() || !venue.trim() || !startsAt) {
        throw new Error('Title, venue, and start time are required');
      }
      const { error: insErr } = await supabase.from('events').insert({
        slug: slugifyTitle(titleEn),
        title_en: titleEn.trim(),
        title_gu: titleGu.trim() || titleEn.trim(),
        title_hi: titleHi.trim() || titleEn.trim(),
        description_en: descEn.trim(),
        description_gu: descGu.trim() || descEn.trim(),
        description_hi: descHi.trim() || descEn.trim(),
        starts_at: new Date(startsAt).toISOString(),
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
        venue: venue.trim(),
        is_public: isPublic,
        created_by: user?.id ?? null,
      });
      if (insErr) throw insErr;
      if (isPublic) {
        await triggerPublicSiteRebuild();
      }
    },
    onSuccess: async () => {
      setCreateOpen(false);
      setTitleEn('');
      setTitleGu('');
      setTitleHi('');
      setDescEn('');
      setDescGu('');
      setDescHi('');
      setVenue('');
      setStartsAt('');
      setEndsAt('');
      setIsPublic(false);
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['events-list'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const events = data?.pages.flatMap((p) => p.items) ?? [];

  const renderEventsGrid = () => {
    if (isLoading) {
      return (
        <div className="grid gap-3 sm:grid-cols-2">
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
    if (events.length === 0) {
      return <EmptyState title={t('events.noEvents')} />;
    }
    return (
      <>
        <div className="grid gap-4 sm:grid-cols-2">
          {events.map((ev) => (
            <Link
              key={ev.id}
              to={`/app/events/${ev.id}`}
              className="block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta"
            >
              <Card className="h-full overflow-hidden transition-colors hover:border-magenta">
                {ev.cover_url ? (
                  <img
                    src={ev.cover_url}
                    alt={getLocalizedTriple(ev.title_en, ev.title_gu, ev.title_hi, i18n.language)}
                    className="h-40 w-full object-cover"
                    loading="lazy"
                  />
                ) : null}
                <CardContent className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-magenta">
                      {new Date(ev.starts_at).toLocaleString()}
                    </span>
                    {ev.is_public ? <Badge variant="brand">{t('events.isPublic')}</Badge> : null}
                  </div>
                  <h2 className="text-base font-bold text-ink">
                    {getLocalizedTriple(ev.title_en, ev.title_gu, ev.title_hi, i18n.language)}
                  </h2>
                  <p className="flex items-center gap-1 text-xs text-muted">
                    <Icon icon={MapPin} size={13} />
                    <span>{ev.venue}</span>
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {hasNextPage ? (
          <div className="flex justify-center pt-2">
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
    <PageTransition className="mx-auto max-w-5xl space-y-6">
      <SeoHead title={`${t('events.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon icon={Calendar} size={22} className="text-magenta" />
          <h1 className="text-2xl font-bold text-ink">{t('events.title')}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/app/gallery">
              <Icon icon={Image} size={15} />
              {t('events.galleryTitle')}
            </Link>
          </Button>
          {isStaff ? (
            <Button
              size="sm"
              onClick={() => {
                setCreateOpen(true);
              }}
            >
              <Icon icon={Plus} size={15} />
              {t('events.addEvent')}
            </Button>
          ) : null}
        </div>
      </div>

      <Tabs
        value={tab}
        onValueChange={(val) => {
          setTab(val as 'upcoming' | 'past');
        }}
      >
        <TabsList>
          <TabsTrigger value="upcoming">{t('events.upcoming')}</TabsTrigger>
          <TabsTrigger value="past">{t('events.past')}</TabsTrigger>
        </TabsList>
        <TabsContent value="upcoming" className="pt-2">
          {renderEventsGrid()}
        </TabsContent>
        <TabsContent value="past" className="pt-2">
          {renderEventsGrid()}
        </TabsContent>
      </Tabs>

      <Dialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={t('events.addEvent')}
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
            label={t('events.venue')}
            value={venue}
            onChange={(e) => {
              setVenue(e.target.value);
            }}
            required
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              type="datetime-local"
              label={t('events.startsAt')}
              value={startsAt}
              onChange={(e) => {
                setStartsAt(e.target.value);
              }}
              required
            />
            <Input
              type="datetime-local"
              label={t('events.endsAt')}
              value={endsAt}
              onChange={(e) => {
                setEndsAt(e.target.value);
              }}
            />
          </div>
          <Input
            label="Description (EN)"
            value={descEn}
            onChange={(e) => {
              setDescEn(e.target.value);
            }}
          />
          <Input
            label="Description (GU)"
            value={descGu}
            onChange={(e) => {
              setDescGu(e.target.value);
            }}
          />
          <Input
            label="Description (HI)"
            value={descHi}
            onChange={(e) => {
              setDescHi(e.target.value);
            }}
          />
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => {
                setIsPublic(e.target.checked);
              }}
              className="h-4 w-4 accent-magenta"
            />
            <span>{t('events.isPublic')}</span>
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
