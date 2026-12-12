import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  MapPin,
  MessageCircle,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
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
  EmptyState,
  ErrorState,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { getLocalizedTriple } from '@/lib/communityData';
import { triggerPublicSiteRebuild } from '@/lib/deployHook';
import { downloadIcsFile } from '@/lib/ics';
import { compressEventPhoto } from '@/lib/imageCompression';
import { getSiteUrl } from '@/lib/seo';
import { supabase } from '@/lib/supabase';
import { buildWhatsAppShareUrl, formatEventShareText } from '@/lib/whatsappShare';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';
  const [uploading, setUploading] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['event-detail', id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error('Missing event id');
      const [{ data: ev, error: evErr }, { data: photos, error: phErr }] = await Promise.all([
        supabase.from('events').select('*').eq('id', id).single(),
        supabase
          .from('event_photos')
          .select('*')
          .eq('event_id', id)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
      ]);
      if (evErr) throw evErr;
      if (phErr) throw phErr;
      return { event: ev, photos };
    },
  });

  const togglePublicMutation = useMutation({
    mutationFn: async (nextPublic: boolean) => {
      if (!id) return;
      const { error: updErr } = await supabase
        .from('events')
        .update({ is_public: nextPublic })
        .eq('id', id);
      if (updErr) throw updErr;
      await triggerPublicSiteRebuild();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['event-detail', id] });
      toast({ title: t('common.save'), variant: 'success' });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const handlePhotoUpload = async (file: File) => {
    if (!id || !user?.id) return;
    if ((data?.photos.length ?? 0) >= 40) {
      toast({ title: t('events.photoLimitNotice'), variant: 'error' });
      return;
    }

    setUploading(true);
    try {
      const { full, thumbnail } = await compressEventPhoto(file);
      const baseName = crypto.randomUUID();
      const fullPath = `${id}/${baseName}.webp`;
      const thumbPath = `${id}/${baseName}_thumb.webp`;

      const [resFull, resThumb] = await Promise.all([
        supabase.storage
          .from('event-photos')
          .upload(fullPath, full.blob, { contentType: 'image/webp', upsert: true }),
        supabase.storage
          .from('event-photos')
          .upload(thumbPath, thumbnail.blob, { contentType: 'image/webp', upsert: true }),
      ]);

      if (resFull.error) throw resFull.error;
      if (resThumb.error) throw resThumb.error;

      const fullUrl = supabase.storage.from('event-photos').getPublicUrl(fullPath).data.publicUrl;
      const thumbUrl = supabase.storage.from('event-photos').getPublicUrl(thumbPath).data.publicUrl;

      const { error: insErr } = await supabase.from('event_photos').insert({
        event_id: id,
        photo_url: fullUrl,
        thumbnail_url: thumbUrl,
        is_public: data?.event.is_public ?? false,
        sort_order: (data?.photos.length ?? 0) + 1,
        uploaded_by: user.id,
      });
      if (insErr) throw insErr;

      if (data?.event.is_public) {
        await triggerPublicSiteRebuild();
      }
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['event-detail', id] });
    } catch (err) {
      toast({
        title: t('common.errorTitle'),
        description: err instanceof Error ? err.message : 'Upload failed',
        variant: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  const deletePhotoMutation = useMutation({
    mutationFn: async (photoId: string) => {
      const { error: delErr } = await supabase.from('event_photos').delete().eq('id', photoId);
      if (delErr) throw delErr;
      if (data?.event.is_public) {
        await triggerPublicSiteRebuild();
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['event-detail', id] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const ev = data?.event;
  const photos = data?.photos ?? [];
  const activePhoto = lightboxIdx !== null ? photos[lightboxIdx] : undefined;

  const localizedTitle = ev
    ? getLocalizedTriple(ev.title_en, ev.title_gu, ev.title_hi, i18n.language)
    : t('events.title');
  const localizedDesc = ev
    ? getLocalizedTriple(ev.description_en, ev.description_gu, ev.description_hi, i18n.language)
    : '';

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${localizedTitle} | Hubli Patidar Connect`} noindex />

      <Link
        to="/app/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-magenta"
      >
        <Icon icon={ArrowLeft} size={16} />
        {t('events.title')}
      </Link>

      {isLoading ? (
        <CardSkeleton />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : t('common.errorTitle')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : !ev ? (
        <EmptyState title={t('events.noEvents')} />
      ) : (
        <>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{localizedTitle}</CardTitle>
                {ev.is_public ? <Badge variant="brand">{t('events.isPublic')}</Badge> : null}
              </div>
              <p className="text-sm font-semibold text-magenta">
                {new Date(ev.starts_at).toLocaleString()}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-muted">
                <Icon icon={MapPin} size={14} />
                <span>{ev.venue}</span>
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {localizedDesc ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                  {localizedDesc}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    downloadIcsFile(ev.slug, {
                      uid: ev.id,
                      title: localizedTitle,
                      description: localizedDesc,
                      location: ev.venue,
                      startsAt: ev.starts_at,
                      endsAt: ev.ends_at,
                    });
                  }}
                >
                  <Icon icon={CalendarPlus} size={15} />
                  {t('events.addToCalendar')}
                </Button>

                <a
                  href={buildWhatsAppShareUrl(
                    formatEventShareText({
                      title: localizedTitle,
                      dateText: new Date(ev.starts_at).toLocaleString(),
                      venue: ev.venue,
                      publicUrl: ev.is_public ? `${getSiteUrl()}/events/${ev.slug}` : undefined,
                    }),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-button border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-alt"
                >
                  <Icon icon={MessageCircle} size={15} className="text-success" />
                  {t('events.shareWhatsapp')}
                </a>

                {isStaff ? (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={togglePublicMutation.isPending}
                    onClick={() => {
                      togglePublicMutation.mutate(!ev.is_public);
                    }}
                  >
                    <Icon icon={Globe} size={15} />
                    {t('events.isPublic')}: {ev.is_public ? 'ON' : 'OFF'}
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>
                    {t('events.galleryTitle')} ({photos.length}/40)
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted">{t('events.photoLimitNotice')}</p>
                </div>

                {isStaff && photos.length < 40 ? (
                  <div>
                    <label
                      htmlFor="event-photo-upload"
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-button bg-btn-primary px-3.5 py-2 text-xs font-semibold text-on-brand hover:bg-magenta"
                    >
                      <Icon icon={Upload} size={14} />
                      {uploading ? t('common.loading') : t('events.uploadPhoto')}
                    </label>
                    <input
                      id="event-photo-upload"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handlePhotoUpload(f);
                      }}
                    />
                  </div>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              {photos.length === 0 ? (
                <EmptyState title={t('events.noPhotos')} />
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {photos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className="group relative overflow-hidden rounded-tile border border-border bg-surface-alt"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setZoomScale(1);
                          setLightboxIdx(idx);
                        }}
                        className="block w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta"
                      >
                        <img
                          src={photo.thumbnail_url}
                          alt={photo.caption ?? localizedTitle}
                          className="aspect-square w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          loading="lazy"
                        />
                      </button>
                      {isStaff ? (
                        <button
                          type="button"
                          aria-label="Delete photo"
                          onClick={() => {
                            deletePhotoMutation.mutate(photo.id);
                          }}
                          className="absolute right-1.5 top-1.5 rounded-full bg-surface/90 p-1.5 text-ink shadow-sm hover:text-error dark:hover:text-magenta"
                        >
                          <Icon icon={Trash2} size={13} />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Dialog
            open={lightboxIdx !== null}
            onOpenChange={(open) => {
              if (!open) setLightboxIdx(null);
            }}
            title={localizedTitle}
            className="max-w-3xl"
          >
            {activePhoto ? (
              <div className="space-y-3">
                <div className="max-h-[65vh] overflow-auto rounded-tile border border-border bg-bg p-2 text-center">
                  <img
                    src={activePhoto.photo_url}
                    alt={activePhoto.caption ?? localizedTitle}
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
                        setLightboxIdx((prev) =>
                          prev === null ? 0 : (prev - 1 + photos.length) % photos.length,
                        );
                      }}
                    >
                      <Icon icon={ChevronLeft} size={15} />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setLightboxIdx((prev) => (prev === null ? 0 : (prev + 1) % photos.length));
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
                    href={activePhoto.photo_url}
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
        </>
      )}
    </PageTransition>
  );
}
