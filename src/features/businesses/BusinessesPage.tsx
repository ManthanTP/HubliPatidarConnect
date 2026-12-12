import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Avatar,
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
import { FIRM_TYPES, getTelHref, getWhatsAppHref } from '@/lib/communityData';
import { compressAvatar } from '@/lib/imageCompression';
import { supabase } from '@/lib/supabase';

const PAGE_SIZE = 20;

interface FirmListItem {
  id: string;
  person_id: string;
  firm_name: string;
  firm_type: string;
  address: string | null;
  phone: string | null;
  logo_url: string | null;
  ownerName: string;
}

export function BusinessesPage() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFirmId, setEditingFirmId] = useState<string | null>(null);
  const [firmName, setFirmName] = useState('');
  const [firmType, setFirmType] = useState<string>(FIRM_TYPES[0]);
  const [firmAddress, setFirmAddress] = useState('');
  const [firmPhone, setFirmPhone] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['businesses-directory', searchText, typeFilter],
      initialPageParam: null as string | null,
      queryFn: async ({ pageParam }) => {
        let query = supabase
          .from('firms')
          .select('id, person_id, firm_name, firm_type, address, phone, logo_url')
          .order('id', { ascending: true })
          .limit(PAGE_SIZE + 1);

        if (pageParam) {
          query = query.gt('id', pageParam);
        }
        if (typeFilter) {
          query = query.eq('firm_type', typeFilter);
        }
        if (searchText.trim()) {
          const term = searchText.trim();
          query = query.or(`firm_name.ilike.%${term}%,firm_type.ilike.%${term}%`);
        }

        const { data: rows, error: firmsErr } = await query;
        if (firmsErr) throw firmsErr;

        const hasMore = rows.length > PAGE_SIZE;
        const pageRows = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
        const ownerIds = [...new Set(pageRows.map((f) => f.person_id))];
        const ownerMap = new Map<string, string>();
        if (ownerIds.length > 0) {
          const { data: owners } = await supabase
            .from('persons')
            .select('id, full_name')
            .in('id', ownerIds);
          for (const o of owners ?? []) {
            ownerMap.set(o.id, o.full_name);
          }
        }

        const items: FirmListItem[] = pageRows.map((row) => ({
          ...row,
          ownerName: ownerMap.get(row.person_id) ?? '—',
        }));

        return {
          items,
          nextCursor: hasMore ? (pageRows[pageRows.length - 1]?.id ?? null) : null,
        };
      },
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    });

  const openCreateDialog = () => {
    setEditingFirmId(null);
    setFirmName('');
    setFirmType(FIRM_TYPES[0]);
    setFirmAddress('');
    setFirmPhone('');
    setLogoFile(null);
    setDialogOpen(true);
  };

  const openEditDialog = (firm: FirmListItem) => {
    setEditingFirmId(firm.id);
    setFirmName(firm.firm_name);
    setFirmType(firm.firm_type);
    setFirmAddress(firm.address ?? '');
    setFirmPhone(firm.phone ?? '');
    setLogoFile(null);
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!profile?.person_id || !user?.id) {
        throw new Error('Your account is not linked to a person record yet.');
      }
      if (!firmName.trim()) {
        throw new Error('Business name is required');
      }

      let uploadedLogoUrl: string | undefined;
      if (logoFile) {
        const compressed = await compressAvatar(logoFile);
        const path = `${user.id}/${crypto.randomUUID()}.webp`;
        const { error: uploadErr } = await supabase.storage
          .from('firm-logos')
          .upload(path, compressed.blob, {
            contentType: 'image/webp',
            upsert: true,
          });
        if (uploadErr) throw uploadErr;
        const { data: publicUrlData } = supabase.storage.from('firm-logos').getPublicUrl(path);
        uploadedLogoUrl = publicUrlData.publicUrl;
      }

      if (editingFirmId) {
        const updates: {
          firm_name: string;
          firm_type: string;
          address: string | null;
          phone: string | null;
          logo_url?: string;
        } = {
          firm_name: firmName.trim(),
          firm_type: firmType,
          address: firmAddress.trim() || null,
          phone: firmPhone.trim() || null,
        };
        if (uploadedLogoUrl) {
          updates.logo_url = uploadedLogoUrl;
        }
        const { error: updateErr } = await supabase
          .from('firms')
          .update(updates)
          .eq('id', editingFirmId);
        if (updateErr) throw updateErr;
      } else {
        const { error: insertErr } = await supabase.from('firms').insert({
          person_id: profile.person_id,
          firm_name: firmName.trim(),
          firm_type: firmType,
          address: firmAddress.trim() || null,
          phone: firmPhone.trim() || null,
          logo_url: uploadedLogoUrl ?? null,
        });
        if (insertErr) throw insertErr;
      }
    },
    onSuccess: async () => {
      setDialogOpen(false);
      toast({ title: t('businesses.saved'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['businesses-directory'] });
      await queryClient.invalidateQueries({ queryKey: ['members-directory'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (firmId: string) => {
      const { error: delErr } = await supabase.from('firms').delete().eq('id', firmId);
      if (delErr) throw delErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['businesses-directory'] });
      await queryClient.invalidateQueries({ queryKey: ['members-directory'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const firms = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6">
      <SeoHead title={`${t('businesses.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon icon={Building2} size={22} className="text-magenta" />
          <h1 className="text-2xl font-bold text-ink">{t('businesses.title')}</h1>
        </div>
        {profile?.person_id ? (
          <Button size="sm" onClick={openCreateDialog}>
            <Icon icon={Plus} size={16} />
            {t('businesses.addFirm')}
          </Button>
        ) : null}
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
          <Input
            label={t('nav.search')}
            placeholder={t('businesses.searchPlaceholder')}
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
            }}
          />
          <div className="space-y-1.5">
            <label htmlFor="firm-type-filter" className="block text-sm font-medium text-ink">
              {t('businesses.firmType')}
            </label>
            <select
              id="firm-type-filter"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              <option value="">{t('businesses.allTypes')}</option>
              {FIRM_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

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
      ) : firms.length === 0 ? (
        <EmptyState title={t('businesses.emptyTitle')} description={t('businesses.emptyDesc')} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {firms.map((firm) => {
              const canManage =
                profile?.role === 'admin' ||
                (Boolean(profile?.person_id) && firm.person_id === profile?.person_id);
              return (
                <Card key={firm.id}>
                  <CardContent className="flex items-start gap-3 p-4">
                    <Avatar src={firm.logo_url} name={firm.firm_name} size="md" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-semibold text-ink">{firm.firm_name}</p>
                        {canManage ? (
                          <div className="flex shrink-0 gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              aria-label="Edit business"
                              onClick={() => {
                                openEditDialog(firm);
                              }}
                            >
                              <Icon icon={Pencil} size={13} />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              aria-label="Delete business"
                              onClick={() => {
                                deleteMutation.mutate(firm.id);
                              }}
                            >
                              <Icon icon={Trash2} size={13} />
                            </Button>
                          </div>
                        ) : null}
                      </div>

                      <Badge variant="brand">{firm.firm_type}</Badge>
                      <p className="text-xs text-muted">
                        <Link
                          to={`/app/members/${firm.person_id}`}
                          className="font-medium hover:underline"
                        >
                          {firm.ownerName}
                        </Link>
                      </p>
                      {firm.address ? (
                        <p className="flex items-center gap-1 text-xs text-muted">
                          <Icon icon={MapPin} size={12} />
                          <span>{firm.address}</span>
                        </p>
                      ) : null}
                      {firm.phone ? (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <a
                            href={getTelHref(firm.phone)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline dark:text-magenta"
                          >
                            <Icon icon={Phone} size={12} />
                            {firm.phone}
                          </a>
                          <a
                            href={getWhatsAppHref(firm.phone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-success hover:underline"
                          >
                            <Icon icon={MessageCircle} size={12} />
                            {t('directory.whatsapp')}
                          </a>
                        </div>
                      ) : null}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen} title={t('businesses.addFirm')}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-3"
        >
          <Input
            label={t('businesses.firmName')}
            value={firmName}
            onChange={(e) => {
              setFirmName(e.target.value);
            }}
            required
          />
          <div className="space-y-1.5">
            <label htmlFor="dialog-firm-type" className="block text-sm font-medium text-ink">
              {t('businesses.firmType')}
            </label>
            <select
              id="dialog-firm-type"
              value={firmType}
              onChange={(e) => {
                setFirmType(e.target.value);
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              {FIRM_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>
          <Input
            label={t('businesses.address')}
            value={firmAddress}
            onChange={(e) => {
              setFirmAddress(e.target.value);
            }}
          />
          <Input
            label={t('businesses.phone')}
            value={firmPhone}
            onChange={(e) => {
              setFirmPhone(e.target.value);
            }}
          />
          <div className="space-y-1.5">
            <label htmlFor="firm-logo-input" className="block text-sm font-medium text-ink">
              {t('businesses.logo')}
            </label>
            <label
              htmlFor="firm-logo-input"
              className="flex cursor-pointer items-center gap-2 rounded-button border border-dashed border-border bg-surface-alt px-3 py-2 text-xs text-muted hover:border-magenta"
            >
              <Icon icon={Upload} size={15} />
              <span>{logoFile ? logoFile.name : t('businesses.logo')}</span>
            </label>
            <input
              id="firm-logo-input"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                setLogoFile(e.target.files?.[0] ?? null);
              }}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDialogOpen(false);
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
