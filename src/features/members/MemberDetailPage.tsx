import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  Droplet,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardSkeleton,
  CardTitle,
  EmptyState,
  ErrorState,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { getLocalizedName, getTelHref, getWhatsAppHref } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

export function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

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

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['member-detail', id],
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) throw new Error('Missing member id');
      const { data: person, error: pErr } = await supabase
        .from('persons')
        .select('*')
        .eq('id', id)
        .single();
      if (pErr) throw pErr;

      const [{ data: family }, { data: contact }, { data: firms }, { data: sgLinks }] =
        await Promise.all([
          supabase.from('families').select('id, name').eq('id', person.family_id).maybeSingle(),
          supabase
            .from('person_contacts')
            .select('phone, hide_phone, email')
            .eq('person_id', id)
            .maybeSingle(),
          supabase
            .from('firms')
            .select('id, firm_name, firm_type, address, phone, logo_url')
            .eq('person_id', id)
            .order('firm_name'),
          supabase.from('subgroup_members').select('subgroup_id, role_title').eq('person_id', id),
        ]);

      let subgroupNames: Array<{ id: string; name: string; roleTitle: string | null }> = [];
      if (sgLinks && sgLinks.length > 0) {
        const sgIds = sgLinks.map((s) => s.subgroup_id);
        const { data: sgRows } = await supabase
          .from('subgroups')
          .select('id, name_en, name_gu, name_hi')
          .in('id', sgIds);
        const sgMap = new Map((sgRows ?? []).map((sg) => [sg.id, sg]));
        subgroupNames = sgLinks.map((link) => ({
          id: link.subgroup_id,
          name: getLocalizedName(sgMap.get(link.subgroup_id), i18n.language),
          roleTitle: link.role_title,
        }));
      }

      setSelectedGroupId(person.group_id ?? '');

      return {
        person,
        familyName: family?.name ?? '—',
        contact,
        firms: firms ?? [],
        subgroups: subgroupNames,
      };
    },
  });

  const assignGroupMutation = useMutation({
    mutationFn: async (groupId: string) => {
      if (!id || !groupId) return;
      const { error: rpcError } = await supabase.rpc('staff_assign_person_group', {
        p_person_id: id,
        p_group_id: groupId,
      });
      if (rpcError) throw rpcError;
    },
    onSuccess: async () => {
      toast({ title: t('directory.groupAssigned'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['member-detail', id] });
      await queryClient.invalidateQueries({ queryKey: ['members-directory'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const memberGroup = (groups ?? []).find((g) => g.id === data?.person.group_id);

  return (
    <PageTransition className="mx-auto max-w-3xl space-y-6">
      <SeoHead
        title={`${data?.person.full_name ?? t('nav.members')} | Hubli Patidar Connect`}
        noindex
      />

      <Link
        to="/app/members"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-magenta"
      >
        <Icon icon={ArrowLeft} size={16} />
        {t('directory.title')}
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
      ) : !data ? (
        <EmptyState title={t('directory.emptyTitle')} description={t('directory.emptyDesc')} />
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-wrap items-start gap-4 p-6">
              <Avatar src={data.person.photo_url} name={data.person.full_name} size="lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <h1 className="text-2xl font-bold text-ink">{data.person.full_name}</h1>
                  {data.person.full_name_local ? (
                    <p className="text-sm text-muted">{data.person.full_name_local}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="neutral">{data.familyName}</Badge>
                  {memberGroup ? (
                    <Badge variant="brand">{getLocalizedName(memberGroup, i18n.language)}</Badge>
                  ) : null}
                  {data.person.blood_group ? (
                    <Badge variant={data.person.is_blood_donor ? 'magenta' : 'neutral'}>
                      <Icon icon={Droplet} size={12} className="mr-1" />
                      {data.person.blood_group}
                    </Badge>
                  ) : null}
                </div>

                {data.person.occupation ? (
                  <p className="text-sm text-ink">
                    <span className="font-medium text-muted">{t('directory.occupation')}: </span>
                    {data.person.occupation}
                  </p>
                ) : null}

                {data.person.area ? (
                  <p className="flex items-center gap-1.5 text-sm text-muted">
                    <Icon icon={MapPin} size={14} />
                    <span>{data.person.area}</span>
                  </p>
                ) : null}

                {data.contact?.phone ? (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <a
                      href={getTelHref(data.contact.phone)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-button bg-btn-primary px-4 py-2 text-sm font-semibold text-on-brand hover:bg-magenta"
                    >
                      <Icon icon={Phone} size={15} />
                      {t('directory.call')}: {data.contact.phone}
                    </a>
                    <a
                      href={getWhatsAppHref(data.contact.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-button border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-alt"
                    >
                      <Icon icon={MessageCircle} size={15} className="text-success" />
                      {t('directory.whatsapp')}
                    </a>
                  </div>
                ) : (
                  <p className="inline-flex items-center gap-1.5 pt-2 text-xs text-muted">
                    <Icon icon={Lock} size={13} />
                    {t('directory.phoneHidden')}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {data.subgroups.length > 0 ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Icon icon={Users} size={18} className="text-magenta" />
                  <CardTitle>{t('groups.subgroups')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {data.subgroups.map((sg) => (
                  <Badge key={sg.id} variant="brand">
                    {sg.name}
                    {sg.roleTitle ? ` (${sg.roleTitle})` : ''}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {data.firms.length > 0 ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Icon icon={Building2} size={18} className="text-magenta" />
                  <CardTitle>{t('directory.firms')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.firms.map((firm) => (
                  <div
                    key={firm.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-button border border-border bg-surface-alt p-3"
                  >
                    <div>
                      <p className="font-semibold text-ink">{firm.firm_name}</p>
                      <p className="text-xs text-muted">{firm.firm_type}</p>
                      {firm.address ? (
                        <p className="mt-1 text-xs text-muted">{firm.address}</p>
                      ) : null}
                    </div>
                    {firm.phone ? (
                      <a
                        href={getTelHref(firm.phone)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline dark:text-magenta"
                      >
                        <Icon icon={Phone} size={13} />
                        {firm.phone}
                      </a>
                    ) : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {isStaff ? (
            <Card>
              <CardHeader>
                <CardTitle>{t('directory.assignGroup')}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <select
                  aria-label={t('directory.assignGroup')}
                  value={selectedGroupId}
                  onChange={(e) => {
                    setSelectedGroupId(e.target.value);
                  }}
                  className="min-h-[44px] flex-1 rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
                >
                  <option value="">{t('directory.allGroups')}</option>
                  {(groups ?? []).map((g) => (
                    <option key={g.id} value={g.id}>
                      {getLocalizedName(g, i18n.language)}
                    </option>
                  ))}
                </select>
                <Button
                  loading={assignGroupMutation.isPending}
                  onClick={() => {
                    assignGroupMutation.mutate(selectedGroupId);
                  }}
                >
                  {t('common.save')}
                </Button>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </PageTransition>
  );
}
