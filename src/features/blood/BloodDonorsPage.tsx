import { useInfiniteQuery } from '@tanstack/react-query';
import { Droplet, MapPin, Phone } from 'lucide-react';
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
  EmptyState,
  ErrorState,
  Input,
  PageTransition,
} from '@/components/ui';
import { BLOOD_GROUPS, getTelHref } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

const PAGE_SIZE = 20;

export function BloodDonorsPage() {
  const { t } = useTranslation();
  const [bloodGroup, setBloodGroup] = useState('');
  const [area, setArea] = useState('');

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['blood-donors', bloodGroup, area],
      initialPageParam: null as string | null,
      queryFn: async ({ pageParam }) => {
        let query = supabase
          .from('persons')
          .select('id, full_name, full_name_local, blood_group, area, photo_url')
          .eq('is_blood_donor', true)
          .order('id', { ascending: true })
          .limit(PAGE_SIZE + 1);

        if (pageParam) {
          query = query.gt('id', pageParam);
        }
        if (bloodGroup) {
          query = query.eq('blood_group', bloodGroup);
        }
        if (area.trim()) {
          query = query.ilike('area', `%${area.trim()}%`);
        }

        const { data: rows, error: err } = await query;
        if (err) throw err;

        const hasMore = rows.length > PAGE_SIZE;
        const pageRows = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
        const personIds = pageRows.map((p) => p.id);
        const phoneMap = new Map<string, string>();
        if (personIds.length > 0) {
          const { data: contacts } = await supabase
            .from('person_contacts')
            .select('person_id, phone')
            .in('person_id', personIds);
          for (const c of contacts ?? []) {
            if (c.phone) phoneMap.set(c.person_id, c.phone);
          }
        }

        return {
          items: pageRows.map((p) => ({ ...p, phone: phoneMap.get(p.id) ?? null })),
          nextCursor: hasMore ? (pageRows[pageRows.length - 1]?.id ?? null) : null,
        };
      },
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    });

  const donors = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('blood.title')} | Hubli Patidar Connect`} noindex />

      <div>
        <div className="flex items-center gap-2">
          <Icon icon={Droplet} size={22} className="text-magenta" />
          <h1 className="text-2xl font-bold text-ink">{t('blood.title')}</h1>
        </div>
        <p className="mt-1 text-sm text-muted">{t('blood.subtitle')}</p>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="donor-blood-group" className="block text-sm font-medium text-ink">
              {t('directory.bloodGroup')}
            </label>
            <select
              id="donor-blood-group"
              value={bloodGroup}
              onChange={(e) => {
                setBloodGroup(e.target.value);
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              <option value="">{t('directory.allBloodGroups')}</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <Input
            label={t('directory.area')}
            placeholder={t('directory.areaPlaceholder')}
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
            }}
          />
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
      ) : donors.length === 0 ? (
        <EmptyState title={t('blood.emptyTitle')} description={t('blood.emptyDesc')} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {donors.map((donor) => (
              <Card key={donor.id}>
                <CardContent className="flex items-start gap-3 p-4">
                  <Avatar src={donor.photo_url} name={donor.full_name} size="md" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/app/members/${donor.id}`}
                        className="truncate font-semibold text-ink hover:underline"
                      >
                        {donor.full_name}
                      </Link>
                      {donor.blood_group ? (
                        <Badge variant="magenta">{donor.blood_group}</Badge>
                      ) : null}
                    </div>
                    {donor.area ? (
                      <p className="flex items-center gap-1 text-xs text-muted">
                        <Icon icon={MapPin} size={12} />
                        <span>{donor.area}</span>
                      </p>
                    ) : null}
                    {donor.phone ? (
                      <a
                        href={getTelHref(donor.phone)}
                        className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-brand hover:underline dark:text-magenta"
                      >
                        <Icon icon={Phone} size={12} />
                        {donor.phone}
                      </a>
                    ) : (
                      <p className="text-xs text-muted">{t('directory.phoneHidden')}</p>
                    )}
                  </div>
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
    </PageTransition>
  );
}
