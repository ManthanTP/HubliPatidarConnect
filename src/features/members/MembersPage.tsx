import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Building2, Droplet, MapPin, Search } from 'lucide-react';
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
import { BLOOD_GROUPS, getLocalizedName } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

const PAGE_SIZE = 20;

interface MemberListItem {
  id: string;
  family_id: string;
  full_name: string;
  full_name_local: string | null;
  group_id: string | null;
  area: string | null;
  blood_group: string | null;
  is_blood_donor: boolean;
  occupation: string | null;
  photo_url: string | null;
  firms: string[];
}

export function MembersPage() {
  const { t, i18n } = useTranslation();
  const [searchText, setSearchText] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [subgroupFilter, setSubgroupFilter] = useState('');
  const [bloodFilter, setBloodFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');

  const { data: groups } = useQuery({
    queryKey: ['fixed-groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('groups')
        .select('id, name_en, name_gu, name_hi, sort_order')
        .order('sort_order');
      if (error) throw error;
      return data;
    },
  });

  const { data: subgroups } = useQuery({
    queryKey: ['subgroups-list', groupFilter],
    queryFn: async () => {
      let query = supabase
        .from('subgroups')
        .select('id, group_id, name_en, name_gu, name_hi')
        .order('name_en');
      if (groupFilter) {
        query = query.eq('group_id', groupFilter);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: [
        'members-directory',
        searchText,
        groupFilter,
        subgroupFilter,
        bloodFilter,
        areaFilter,
      ],
      initialPageParam: null as string | null,
      queryFn: async ({ pageParam }) => {
        let subgroupPersonIds: string[] | null = null;
        if (subgroupFilter) {
          const { data: sgMembers, error: sgError } = await supabase
            .from('subgroup_members')
            .select('person_id')
            .eq('subgroup_id', subgroupFilter);
          if (sgError) throw sgError;
          subgroupPersonIds = sgMembers.map((row) => row.person_id);
          if (subgroupPersonIds.length === 0) {
            return { items: [] as MemberListItem[], nextCursor: null as string | null };
          }
        }

        let query = supabase
          .from('persons')
          .select(
            'id, family_id, full_name, full_name_local, group_id, area, blood_group, is_blood_donor, occupation, photo_url',
          )
          .order('id', { ascending: true })
          .limit(PAGE_SIZE + 1);

        if (pageParam) {
          query = query.gt('id', pageParam);
        }
        if (groupFilter) {
          query = query.eq('group_id', groupFilter);
        }
        if (bloodFilter) {
          query = query.eq('blood_group', bloodFilter);
        }
        if (areaFilter.trim()) {
          query = query.ilike('area', `%${areaFilter.trim()}%`);
        }
        if (searchText.trim()) {
          const term = searchText.trim();
          query = query.or(`full_name.ilike.%${term}%,full_name_local.ilike.%${term}%`);
        }
        if (subgroupPersonIds) {
          query = query.in('id', subgroupPersonIds);
        }

        const { data: rows, error: personsError } = await query;
        if (personsError) throw personsError;

        const hasMore = rows.length > PAGE_SIZE;
        const pageRows = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
        const personIds = pageRows.map((p) => p.id);

        const firmsByPerson = new Map<string, string[]>();
        if (personIds.length > 0) {
          const { data: firmRows } = await supabase
            .from('firms')
            .select('person_id, firm_name')
            .in('person_id', personIds);
          for (const firm of firmRows ?? []) {
            const list = firmsByPerson.get(firm.person_id) ?? [];
            list.push(firm.firm_name);
            firmsByPerson.set(firm.person_id, list);
          }
        }

        const items: MemberListItem[] = pageRows.map((row) => ({
          ...row,
          firms: firmsByPerson.get(row.id) ?? [],
        }));

        const nextCursor = hasMore ? (pageRows[pageRows.length - 1]?.id ?? null) : null;
        return { items, nextCursor };
      },
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    });

  const groupMap = new Map((groups ?? []).map((g) => [g.id, getLocalizedName(g, i18n.language)]));
  const allMembers = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <PageTransition className="mx-auto max-w-5xl space-y-6">
      <SeoHead title={`${t('directory.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">{t('directory.title')}</h1>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/search"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-button border border-border bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-surface-alt"
          >
            <Icon icon={Search} size={15} />
            {t('nav.search')}
          </Link>
          <Link
            to="/app/blood-donors"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-button border border-border bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-surface-alt"
          >
            <Icon icon={Droplet} size={15} className="text-magenta" />
            {t('nav.bloodDonors')}
          </Link>
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            label={t('nav.search')}
            placeholder={t('directory.searchPlaceholder')}
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
            }}
          />

          <div className="space-y-1.5">
            <label htmlFor="dir-group" className="block text-sm font-medium text-ink">
              {t('directory.allGroups')}
            </label>
            <select
              id="dir-group"
              value={groupFilter}
              onChange={(e) => {
                setGroupFilter(e.target.value);
                setSubgroupFilter('');
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              <option value="">{t('directory.allGroups')}</option>
              {(groups ?? []).map((g) => (
                <option key={g.id} value={g.id}>
                  {getLocalizedName(g, i18n.language)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dir-subgroup" className="block text-sm font-medium text-ink">
              {t('directory.allSubgroups')}
            </label>
            <select
              id="dir-subgroup"
              value={subgroupFilter}
              onChange={(e) => {
                setSubgroupFilter(e.target.value);
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              <option value="">{t('directory.allSubgroups')}</option>
              {(subgroups ?? []).map((sg) => (
                <option key={sg.id} value={sg.id}>
                  {getLocalizedName(sg, i18n.language)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dir-blood" className="block text-sm font-medium text-ink">
              {t('directory.bloodGroup')}
            </label>
            <select
              id="dir-blood"
              value={bloodFilter}
              onChange={(e) => {
                setBloodFilter(e.target.value);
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
            value={areaFilter}
            onChange={(e) => {
              setAreaFilter(e.target.value);
            }}
          />
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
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
      ) : allMembers.length === 0 ? (
        <EmptyState title={t('directory.emptyTitle')} description={t('directory.emptyDesc')} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {allMembers.map((member) => (
              <Link
                key={member.id}
                to={`/app/members/${member.id}`}
                className="block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta"
              >
                <Card className="h-full transition-colors hover:border-magenta">
                  <CardContent className="flex items-start gap-3 p-4">
                    <Avatar src={member.photo_url} name={member.full_name} size="md" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-semibold text-ink">{member.full_name}</p>
                      {member.full_name_local ? (
                        <p className="truncate text-xs text-muted">{member.full_name_local}</p>
                      ) : null}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {member.group_id && groupMap.get(member.group_id) ? (
                          <Badge variant="brand">{groupMap.get(member.group_id)}</Badge>
                        ) : null}
                        {member.blood_group ? (
                          <Badge variant={member.is_blood_donor ? 'magenta' : 'neutral'}>
                            {member.blood_group}
                          </Badge>
                        ) : null}
                      </div>
                      {member.area ? (
                        <p className="flex items-center gap-1 text-xs text-muted">
                          <Icon icon={MapPin} size={12} />
                          <span className="truncate">{member.area}</span>
                        </p>
                      ) : null}
                      {member.firms.length > 0 ? (
                        <p className="flex items-center gap-1 text-xs font-medium text-brand dark:text-magenta">
                          <Icon icon={Building2} size={12} />
                          <span className="truncate">{member.firms.join(', ')}</span>
                        </p>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </Link>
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
