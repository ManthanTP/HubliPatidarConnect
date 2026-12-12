import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Users } from 'lucide-react';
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
  EmptyState,
  ErrorState,
  Input,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { getLocalizedName } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

export function GroupsPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';

  const [sgNameEn, setSgNameEn] = useState('');
  const [sgNameGu, setSgNameGu] = useState('');
  const [sgNameHi, setSgNameHi] = useState('');
  const [postTitle, setPostTitle] = useState('');
  const [postPersonId, setPostPersonId] = useState('');

  const {
    data: groups,
    isLoading: groupsLoading,
    error: groupsError,
    refetch: refetchGroups,
  } = useQuery({
    queryKey: ['fixed-groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('groups')
        .select('id, name_en, name_gu, name_hi, sort_order, is_fixed')
        .order('sort_order');
      if (error) throw error;
      return data;
    },
  });

  const activeGroupId = id ?? groups?.[0]?.id ?? '';

  const {
    data: detail,
    isLoading: detailLoading,
    error: detailError,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ['group-detail', activeGroupId],
    enabled: Boolean(activeGroupId),
    queryFn: async () => {
      const [{ data: subgroups, error: sgErr }, { data: posts, error: pErr }] = await Promise.all([
        supabase
          .from('subgroups')
          .select('id, group_id, name_en, name_gu, name_hi, created_at')
          .eq('group_id', activeGroupId)
          .order('name_en'),
        supabase
          .from('group_posts')
          .select('id, group_id, person_id, post_title, sort_order')
          .eq('group_id', activeGroupId)
          .order('sort_order'),
      ]);
      if (sgErr) throw sgErr;
      if (pErr) throw pErr;

      const postPersonIds = posts.map((p) => p.person_id);
      const personMap = new Map<string, { full_name: string; area: string | null }>();
      if (postPersonIds.length > 0) {
        const { data: people } = await supabase
          .from('persons')
          .select('id, full_name, area')
          .in('id', postPersonIds);
        for (const p of people ?? []) {
          personMap.set(p.id, { full_name: p.full_name, area: p.area });
        }
      }

      return {
        subgroups,
        posts: posts.map((p) => ({
          ...p,
          personName: personMap.get(p.person_id)?.full_name ?? p.person_id,
          personArea: personMap.get(p.person_id)?.area ?? null,
        })),
      };
    },
  });

  const { data: staffMembersList } = useQuery({
    queryKey: ['persons-picker'],
    enabled: isStaff,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('persons')
        .select('id, full_name')
        .order('full_name')
        .limit(250);
      if (error) throw error;
      return data;
    },
  });

  const addSubgroupMutation = useMutation({
    mutationFn: async () => {
      if (!activeGroupId || !sgNameEn.trim()) return;
      const { error } = await supabase.from('subgroups').insert({
        group_id: activeGroupId,
        name_en: sgNameEn.trim(),
        name_gu: sgNameGu.trim() || sgNameEn.trim(),
        name_hi: sgNameHi.trim() || sgNameEn.trim(),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setSgNameEn('');
      setSgNameGu('');
      setSgNameHi('');
      toast({ title: t('groups.addSubgroup'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['group-detail', activeGroupId] });
      await queryClient.invalidateQueries({ queryKey: ['subgroups-list'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const deleteSubgroupMutation = useMutation({
    mutationFn: async (subgroupId: string) => {
      const { error } = await supabase.from('subgroups').delete().eq('id', subgroupId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['group-detail', activeGroupId] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const addPostMutation = useMutation({
    mutationFn: async () => {
      if (!activeGroupId || !postTitle.trim() || !postPersonId) return;
      const { error } = await supabase.from('group_posts').insert({
        group_id: activeGroupId,
        person_id: postPersonId,
        post_title: postTitle.trim(),
        sort_order: (detail?.posts.length ?? 0) + 1,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setPostTitle('');
      setPostPersonId('');
      toast({ title: t('groups.addPost'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['group-detail', activeGroupId] });
      await queryClient.invalidateQueries({ queryKey: ['committee-posts'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async (postId: string) => {
      const { error } = await supabase.from('group_posts').delete().eq('id', postId);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['group-detail', activeGroupId] });
      await queryClient.invalidateQueries({ queryKey: ['committee-posts'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const currentGroup = (groups ?? []).find((g) => g.id === activeGroupId);

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('groups.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">{t('groups.title')}</h1>
        <Link
          to="/app/committee"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-button border border-border bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-surface-alt"
        >
          <Icon icon={Users} size={15} />
          {t('nav.committee')}
        </Link>
      </div>

      {groupsLoading ? (
        <CardSkeleton />
      ) : groupsError ? (
        <ErrorState
          message={groupsError instanceof Error ? groupsError.message : t('common.errorTitle')}
          onRetry={() => {
            void refetchGroups();
          }}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          {(groups ?? []).map((g) => {
            const active = g.id === activeGroupId;
            return (
              <Link
                key={g.id}
                to={`/app/groups/${g.id}`}
                className={
                  active
                    ? 'inline-flex min-h-[40px] items-center rounded-button bg-btn-primary px-4 py-2 text-sm font-semibold text-on-brand'
                    : 'inline-flex min-h-[40px] items-center rounded-button border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-alt'
                }
              >
                {getLocalizedName(g, i18n.language)}
              </Link>
            );
          })}
        </div>
      )}

      {currentGroup ? (
        <Card>
          <CardHeader>
            <CardTitle>{getLocalizedName(currentGroup, i18n.language)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {detailLoading ? (
              <CardSkeleton />
            ) : detailError ? (
              <ErrorState
                message={
                  detailError instanceof Error ? detailError.message : t('common.errorTitle')
                }
                onRetry={() => {
                  void refetchDetail();
                }}
              />
            ) : (
              <>
                <section className="space-y-3">
                  <h2 className="text-base font-semibold text-ink">{t('groups.officeBearers')}</h2>
                  {detail?.posts.length === 0 ? (
                    <EmptyState title={t('groups.noBearers')} />
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(detail?.posts ?? []).map((post) => (
                        <div
                          key={post.id}
                          className="flex items-center justify-between gap-2 rounded-button border border-border bg-surface-alt p-3"
                        >
                          <div>
                            <Link
                              to={`/app/members/${post.person_id}`}
                              className="font-semibold text-ink hover:underline"
                            >
                              {post.personName}
                            </Link>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              <Badge variant="brand">{post.post_title}</Badge>
                              {post.personArea ? (
                                <Badge variant="neutral">{post.personArea}</Badge>
                              ) : null}
                            </div>
                          </div>
                          {isStaff ? (
                            <Button
                              size="sm"
                              variant="outline"
                              aria-label="Remove office bearer"
                              onClick={() => {
                                deletePostMutation.mutate(post.id);
                              }}
                            >
                              <Icon icon={Trash2} size={14} />
                            </Button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}

                  {isStaff ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addPostMutation.mutate();
                      }}
                      className="grid gap-2 rounded-button border border-border p-3 sm:grid-cols-3"
                    >
                      <Input
                        placeholder={t('groups.postTitle')}
                        value={postTitle}
                        onChange={(e) => {
                          setPostTitle(e.target.value);
                        }}
                      />
                      <select
                        aria-label={t('groups.selectPerson')}
                        value={postPersonId}
                        onChange={(e) => {
                          setPostPersonId(e.target.value);
                        }}
                        className="min-h-[44px] rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
                      >
                        <option value="">{t('groups.selectPerson')}</option>
                        {(staffMembersList ?? []).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.full_name}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" loading={addPostMutation.isPending}>
                        <Icon icon={Plus} size={15} />
                        {t('groups.addPost')}
                      </Button>
                    </form>
                  ) : null}
                </section>

                <section className="space-y-3">
                  <h2 className="text-base font-semibold text-ink">{t('groups.subgroups')}</h2>
                  {detail?.subgroups.length === 0 ? (
                    <EmptyState title={t('groups.noSubgroups')} />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {(detail?.subgroups ?? []).map((sg) => (
                        <div
                          key={sg.id}
                          className="inline-flex items-center gap-2 rounded-button border border-border bg-surface-alt px-3 py-1.5 text-sm font-medium text-ink"
                        >
                          <span>{getLocalizedName(sg, i18n.language)}</span>
                          {isStaff ? (
                            <button
                              type="button"
                              aria-label="Remove subgroup"
                              onClick={() => {
                                deleteSubgroupMutation.mutate(sg.id);
                              }}
                              className="text-muted hover:text-error dark:hover:text-magenta"
                            >
                              <Icon icon={Trash2} size={13} />
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}

                  {isStaff ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addSubgroupMutation.mutate();
                      }}
                      className="grid gap-2 rounded-button border border-border p-3 sm:grid-cols-4"
                    >
                      <Input
                        placeholder="Sub-group (EN)"
                        value={sgNameEn}
                        onChange={(e) => {
                          setSgNameEn(e.target.value);
                        }}
                      />
                      <Input
                        placeholder="Sub-group (GU)"
                        value={sgNameGu}
                        onChange={(e) => {
                          setSgNameGu(e.target.value);
                        }}
                      />
                      <Input
                        placeholder="Sub-group (HI)"
                        value={sgNameHi}
                        onChange={(e) => {
                          setSgNameHi(e.target.value);
                        }}
                      />
                      <Button type="submit" loading={addSubgroupMutation.isPending}>
                        <Icon icon={Plus} size={15} />
                        {t('groups.addSubgroup')}
                      </Button>
                    </form>
                  ) : null}
                </section>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}
    </PageTransition>
  );
}
