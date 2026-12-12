import { useQuery } from '@tanstack/react-query';
import { Phone, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardSkeleton,
  EmptyState,
  ErrorState,
  PageTransition,
} from '@/components/ui';
import { getLocalizedName, getTelHref } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

export function CommitteePage() {
  const { t, i18n } = useTranslation();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['committee-posts'],
    queryFn: async () => {
      const [{ data: groups, error: gErr }, { data: posts, error: pErr }] = await Promise.all([
        supabase
          .from('groups')
          .select('id, name_en, name_gu, name_hi, sort_order')
          .order('sort_order'),
        supabase
          .from('group_posts')
          .select('id, group_id, person_id, post_title, sort_order')
          .order('sort_order'),
      ]);
      if (gErr) throw gErr;
      if (pErr) throw pErr;

      const personIds = [...new Set(posts.map((p) => p.person_id))];
      const personMap = new Map<
        string,
        { full_name: string; photo_url: string | null; area: string | null }
      >();
      const phoneMap = new Map<string, string>();

      if (personIds.length > 0) {
        const [{ data: people }, { data: contacts }] = await Promise.all([
          supabase.from('persons').select('id, full_name, photo_url, area').in('id', personIds),
          supabase.from('person_contacts').select('person_id, phone').in('person_id', personIds),
        ]);
        for (const p of people ?? []) {
          personMap.set(p.id, { full_name: p.full_name, photo_url: p.photo_url, area: p.area });
        }
        for (const c of contacts ?? []) {
          if (c.phone) phoneMap.set(c.person_id, c.phone);
        }
      }

      const groupMap = new Map(groups.map((g) => [g.id, g]));
      return posts.map((post) => {
        const person = personMap.get(post.person_id);
        return {
          ...post,
          group: groupMap.get(post.group_id) ?? null,
          personName: person?.full_name ?? post.person_id,
          photoUrl: person?.photo_url ?? null,
          area: person?.area ?? null,
          phone: phoneMap.get(post.person_id) ?? null,
        };
      });
    },
  });

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('groups.committeeTitle')} | Hubli Patidar Connect`} noindex />

      <div className="flex items-center gap-2">
        <Icon icon={ShieldCheck} size={22} className="text-magenta" />
        <h1 className="text-2xl font-bold text-ink">{t('groups.committeeTitle')}</h1>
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
      ) : !data || data.length === 0 ? (
        <EmptyState title={t('groups.noBearers')} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((entry) => (
            <Card key={entry.id}>
              <CardContent className="flex items-start gap-3 p-4">
                <Avatar src={entry.photoUrl} name={entry.personName} size="md" />
                <div className="min-w-0 flex-1 space-y-1">
                  <Link
                    to={`/app/members/${entry.person_id}`}
                    className="block truncate font-semibold text-ink hover:underline"
                  >
                    {entry.personName}
                  </Link>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="magenta">{entry.post_title}</Badge>
                    {entry.group ? (
                      <Badge variant="brand">{getLocalizedName(entry.group, i18n.language)}</Badge>
                    ) : null}
                  </div>
                  {entry.phone ? (
                    <a
                      href={getTelHref(entry.phone)}
                      className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-brand hover:underline dark:text-magenta"
                    >
                      <Icon icon={Phone} size={12} />
                      {entry.phone}
                    </a>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
