import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Button,
  Card,
  CardContent,
  CardSkeleton,
  EmptyState,
  ErrorState,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { supabase } from '@/lib/supabase';

interface FamilyPendingItem {
  id: string;
  status: string;
  persons: { full_name: string } | null;
}

export function FamilyApprovalsPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const {
    data: pendingMembers,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['family', 'pending-approvals', profile?.family_id],
    enabled: Boolean(profile?.family_id),
    queryFn: async () => {
      if (!profile?.family_id) return [];
      const { data, error: qErr } = await supabase
        .from('profiles')
        .select('id, status, persons!profiles_person_id_fkey(full_name)')
        .eq('family_id', profile.family_id)
        .eq('status', 'pending')
        .overrideTypes<FamilyPendingItem[], { merge: false }>();
      if (qErr) throw qErr;
      return data;
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (profileId: string) => {
      const { error: rpcErr } = await supabase.rpc('approve_member', { p_profile_id: profileId });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['family', 'pending-approvals'] });
      toast({ title: t('admin.memberApproved'), variant: 'success' });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (profileId: string) => {
      const { error: rpcErr } = await supabase.rpc('reject_member', { p_profile_id: profileId });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['family', 'pending-approvals'] });
      toast({ title: t('admin.memberRejected'), variant: 'success' });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  return (
    <PageTransition className="mx-auto max-w-3xl space-y-5">
      <SeoHead title={`${t('admin.familyHeadTitle')} | Hubli Patidar Connect`} noindex />
      <div>
        <h1 className="text-2xl font-bold text-ink">{t('admin.familyHeadTitle')}</h1>
        <p className="mt-1 text-sm text-muted">{t('admin.familyHeadSubtitle')}</p>
      </div>

      {isLoading ? (
        <CardSkeleton />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Failed to load family approvals'}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : !pendingMembers || pendingMembers.length === 0 ? (
        <EmptyState title={t('admin.noPendingTitle')} description={t('admin.noPendingDesc')} />
      ) : (
        <div className="space-y-3">
          {pendingMembers.map((member) => (
            <Card key={member.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                <p className="font-semibold text-ink">{member.persons?.full_name ?? member.id}</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      approveMutation.mutate(member.id);
                    }}
                    loading={approveMutation.isPending}
                  >
                    <Icon icon={Check} size={15} />
                    {t('admin.approve')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      rejectMutation.mutate(member.id);
                    }}
                    loading={rejectMutation.isPending}
                  >
                    <Icon icon={X} size={15} />
                    {t('admin.reject')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
