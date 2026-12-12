import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Download, Image, ZoomIn, ZoomOut } from 'lucide-react';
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
} from '@/components/ui';
import { getLocalizedTriple } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

interface GalleryItem {
  id: string;
  eventId: string;
  eventTitle: string;
  year: number;
  photoUrl: string;
  thumbnailUrl: string;
  caption: string | null;
}

export function GalleryPage() {
  const { t, i18n } = useTranslation();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['member-gallery', i18n.language],
    queryFn: async () => {
      const [{ data: events, error: evErr }, { data: photos, error: phErr }] = await Promise.all([
        supabase
          .from('events')
          .select('id, title_en, title_gu, title_hi, starts_at')
          .order('starts_at', { ascending: false })
          .limit(80),
        supabase
          .from('event_photos')
          .select('id, event_id, photo_url, thumbnail_url, caption, created_at')
          .order('created_at', { ascending: false })
          .limit(200),
      ]);
      if (evErr) throw evErr;
      if (phErr) throw phErr;

      const eventMap = new Map(events.map((e) => [e.id, e]));
      const items: GalleryItem[] = [];
      for (const ph of photos) {
        const ev = eventMap.get(ph.event_id);
        if (!ev) continue;
        items.push({
          id: ph.id,
          eventId: ev.id,
          eventTitle: getLocalizedTriple(ev.title_en, ev.title_gu, ev.title_hi, i18n.language),
          year: new Date(ev.starts_at).getFullYear(),
          photoUrl: ph.photo_url,
          thumbnailUrl: ph.thumbnail_url,
          caption: ph.caption,
        });
      }
      return items;
    },
  });

  const items = data ?? [];
  const years = [...new Set(items.map((i) => i.year))].sort((a, b) => b - a);
  const activeItem = selectedIdx !== null ? items[selectedIdx] : undefined;

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6">
      <SeoHead title={`${t('events.galleryTitle')} | Hubli Patidar Connect`} noindex />

      <div className="flex items-center gap-2">
        <Icon icon={Image} size={22} className="text-magenta" />
        <h1 className="text-2xl font-bold text-ink">{t('events.galleryTitle')}</h1>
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
      ) : items.length === 0 ? (
        <EmptyState title={t('events.noPhotos')} />
      ) : (
        <div className="space-y-6">
          {years.map((year) => {
            const yearItems = items.filter((item) => item.year === year);
            return (
              <Card key={year}>
                <CardHeader>
                  <CardTitle>{String(year)}</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {yearItems.map((item) => {
                    const globalIdx = items.findIndex((x) => x.id === item.id);
                    return (
                      <div key={item.id} className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setZoomScale(1);
                            setSelectedIdx(globalIdx);
                          }}
                          className="block w-full overflow-hidden rounded-tile border border-border bg-surface-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta"
                        >
                          <img
                            src={item.thumbnailUrl}
                            alt={item.caption ?? item.eventTitle}
                            className="aspect-square w-full object-cover"
                            loading="lazy"
                          />
                        </button>
                        <Link
                          to={`/app/events/${item.eventId}`}
                          className="block truncate text-xs font-medium text-muted hover:text-magenta"
                        >
                          {item.eventTitle}
                        </Link>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={selectedIdx !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedIdx(null);
        }}
        title={activeItem?.eventTitle ?? t('events.galleryTitle')}
        className="max-w-3xl"
      >
        {activeItem ? (
          <div className="space-y-3">
            <div className="max-h-[65vh] overflow-auto rounded-tile border border-border bg-bg p-2 text-center">
              <img
                src={activeItem.photoUrl}
                alt={activeItem.caption ?? activeItem.eventTitle}
                style={{ transform: `scale(${String(zoomScale)})`, transformOrigin: 'center' }}
                className="mx-auto max-h-[60vh] object-contain transition-transform"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedIdx((prev) =>
                      prev === null ? 0 : (prev - 1 + items.length) % items.length,
                    );
                  }}
                >
                  <Icon icon={ChevronLeft} size={15} />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedIdx((prev) => (prev === null ? 0 : (prev + 1) % items.length));
                  }}
                >
                  <Icon icon={ChevronRight} size={15} />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setZoomScale((z) => Math.min(2.5, z + 0.25));
                  }}
                >
                  <Icon icon={ZoomIn} size={15} />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setZoomScale((z) => Math.max(1, z - 0.25));
                  }}
                >
                  <Icon icon={ZoomOut} size={15} />
                </Button>
              </div>
              <a
                href={activeItem.photoUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-button border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-alt"
              >
                <Icon icon={Download} size={14} />
                {t('events.downloadPhoto')}
              </a>
            </div>
          </div>
        ) : null}
      </Dialog>
    </PageTransition>
  );
}
