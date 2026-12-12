import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, KeyRound, X } from 'lucide-react';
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
  CardHeader,
  CardTitle,
  CardSkeleton,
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
import { AdminActivityVersionTab } from '@/features/staff/AdminActivityVersionTab';
import { AdminImportExportTab } from '@/features/staff/AdminImportExportTab';
import { DuplicateCheckTab } from '@/features/staff/DuplicateCheckTab';
import { PublicContentTab } from '@/features/staff/PublicContentTab';
import { StaffComplaintsBoardTab } from '@/features/staff/StaffComplaintsBoardTab';
import { StaffDashboardTab } from '@/features/staff/StaffDashboardTab';
import { StaffInvitesTab } from '@/features/staff/StaffInvitesTab';
import { StaffSecuritySettingsTab } from '@/features/staff/StaffSecuritySettingsTab';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

interface MemberProfileItem {
  id: string;
  role: Database['public']['Enums']['app_role'];
  status: Database['public']['Enums']['member_status'];
  is_family_head: boolean;
  family_id: string | null;
  created_at: string;
  families: { name: string; code: string } | null;
  persons: { full_name: string } | null;
}

export function AdminPage() {
  const { t } = useTranslation();
  const { session, profile } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const isAdmin = profile?.role === 'admin';

  const [selectedUserId, setSelectedUserId] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const {
    data: members,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'profiles'],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error: qErr } = await supabase
        .from('profiles')
        .select(
          'id, role, status, is_family_head, family_id, created_at, families!profiles_family_id_fkey(name, code), persons!profiles_person_id_fkey(full_name)',
        )
        .order('created_at', { ascending: false })
        .overrideTypes<MemberProfileItem[], { merge: false }>();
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
      await queryClient.invalidateQueries({ queryKey: ['admin', 'profiles'] });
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
      await queryClient.invalidateQueries({ queryKey: ['admin', 'profiles'] });
      toast({ title: t('admin.memberRejected'), variant: 'success' });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const roleMutation = useMutation({
    mutationFn: async ({
      profileId,
      role,
    }: {
      profileId: string;
      role: Database['public']['Enums']['app_role'];
    }) => {
      const { error: rpcErr } = await supabase.rpc('admin_set_role', {
        p_profile_id: profileId,
        p_role: role,
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'profiles'] });
      toast({ title: t('admin.setRoleSuccess'), variant: 'success' });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      profileId,
      status,
    }: {
      profileId: string;
      status: Database['public']['Enums']['member_status'];
    }) => {
      const { error: rpcErr } = await supabase.rpc('admin_set_status', {
        p_profile_id: profileId,
        p_status: status,
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'profiles'] });
      toast({ title: t('admin.setStatusSuccess'), variant: 'success' });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);

    if (!selectedUserId) {
      setResetError('Select a member first.');
      return;
    }
    if (tempPassword.length < 8) {
      setResetError(t('auth.invalidPassword'));
      return;
    }

    const accessToken = session?.access_token;
    if (!accessToken) {
      setResetError('Missing active session.');
      return;
    }

    setResetting(true);
    try {
      const response = await supabase.functions.invoke<{ error?: string }>('reset-user-password', {
        body: { targetUserId: selectedUserId, temporaryPassword: tempPassword },
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (response.error) {
        const message =
          response.error instanceof Error ? response.error.message : 'Failed to reset password';
        setResetError(message);
        return;
      }
      if (response.data?.error) {
        setResetError(response.data.error);
        return;
      }

      setTempPassword('');
      toast({ title: t('admin.resetSuccess'), variant: 'success' });
    } finally {
      setResetting(false);
    }
  };

  if (!isAdmin) {
    return (
      <PageTransition className="mx-auto max-w-4xl space-y-6">
        <SeoHead title={`${t('nav.staffPanel')} | Hubli Patidar Connect`} noindex />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-ink">{t('nav.staffPanel')}</h1>
            <Badge variant="brand">manager</Badge>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/app/groups">{t('groups.title')}</Link>
          </Button>
        </div>
        <Tabs defaultValue="dashboard">
          <TabsList className="flex-wrap">
            <TabsTrigger value="dashboard">{t('tools.dashboardTab')}</TabsTrigger>
            <TabsTrigger value="ops">{t('tools.complaintsBoardTab')}</TabsTrigger>
            <TabsTrigger value="duplicates">{t('profile.duplicateTab')}</TabsTrigger>
            <TabsTrigger value="public">{t('events.isPublic')}</TabsTrigger>
            <TabsTrigger value="export">{t('tools.importExportTab')}</TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
            <StaffDashboardTab />
          </TabsContent>
          <TabsContent value="ops">
            <StaffComplaintsBoardTab />
          </TabsContent>
          <TabsContent value="duplicates">
            <DuplicateCheckTab />
          </TabsContent>
          <TabsContent value="public">
            <PublicContentTab />
          </TabsContent>
          <TabsContent value="export">
            <AdminImportExportTab />
          </TabsContent>
        </Tabs>
      </PageTransition>
    );
  }

  const pendingMembers = (members ?? []).filter((m) => m.status === 'pending');

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <SeoHead title={`${t('nav.staffPanel')} | Hubli Patidar Connect`} noindex />

      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-ink">{t('nav.staffPanel')}</h1>
        <Badge variant="magenta">admin</Badge>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Failed to load profiles'}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <Tabs defaultValue="dashboard">
          <TabsList className="flex-wrap">
            <TabsTrigger value="dashboard">{t('tools.dashboardTab')}</TabsTrigger>
            <TabsTrigger value="pending">
              {t('admin.pendingTab')} ({pendingMembers.length})
            </TabsTrigger>
            <TabsTrigger value="members">{t('admin.membersTab')}</TabsTrigger>
            <TabsTrigger value="ops">{t('tools.complaintsBoardTab')}</TabsTrigger>
            <TabsTrigger value="duplicates">{t('profile.duplicateTab')}</TabsTrigger>
            <TabsTrigger value="public">{t('events.isPublic')}</TabsTrigger>
            <TabsTrigger value="export">{t('tools.importExportTab')}</TabsTrigger>
            <TabsTrigger value="activity">{t('tools.activityTab')}</TabsTrigger>
            <TabsTrigger value="invites">{t('admin.invitesTab')}</TabsTrigger>
            <TabsTrigger value="reset">{t('admin.resetPasswordTab')}</TabsTrigger>
            <TabsTrigger value="security">{t('admin.securityTab')}</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <StaffDashboardTab />
          </TabsContent>

          <TabsContent value="pending" className="space-y-3">
            {pendingMembers.length === 0 ? (
              <EmptyState
                title={t('admin.noPendingTitle')}
                description={t('admin.noPendingDesc')}
              />
            ) : (
              pendingMembers.map((member) => (
                <Card key={member.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div>
                      <p className="font-semibold text-ink">
                        {member.persons?.full_name ?? member.id}
                      </p>
                      <p className="text-xs text-muted">
                        {t('admin.familyLabel')}: {member.families?.name ?? '—'} (
                        {member.families?.code ?? '—'})
                      </p>
                      {member.is_family_head ? (
                        <Badge variant="brand" className="mt-2">
                          {t('appHome.familyHeadBadge')}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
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
              ))
            )}
          </TabsContent>

          <TabsContent value="members" className="space-y-3">
            {(members ?? []).map((member) => (
              <Card key={member.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-semibold text-ink">
                      {member.persons?.full_name ?? member.id}
                    </p>
                    <p className="text-xs text-muted">
                      {member.families?.name ?? '—'} ({member.families?.code ?? '—'})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`${t('admin.roleLabel')} for ${member.persons?.full_name ?? member.id}`}
                      value={member.role}
                      onChange={(e) => {
                        roleMutation.mutate({
                          profileId: member.id,
                          role: e.target.value as Database['public']['Enums']['app_role'],
                        });
                      }}
                      className="min-h-[36px] rounded-button border border-border bg-surface px-2.5 text-xs font-semibold text-ink dark:border-muted/60"
                    >
                      <option value="user">user</option>
                      <option value="manager">manager</option>
                      <option value="admin">admin</option>
                    </select>

                    <select
                      aria-label={`${t('admin.statusLabel')} for ${member.persons?.full_name ?? member.id}`}
                      value={member.status}
                      onChange={(e) => {
                        statusMutation.mutate({
                          profileId: member.id,
                          status: e.target.value as Database['public']['Enums']['member_status'],
                        });
                      }}
                      className="min-h-[36px] rounded-button border border-border bg-surface px-2.5 text-xs font-semibold text-ink dark:border-muted/60"
                    >
                      <option value="pending">pending</option>
                      <option value="approved">approved</option>
                      <option value="rejected">rejected</option>
                      <option value="suspended">suspended</option>
                    </select>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="invites">
            <StaffInvitesTab />
          </TabsContent>

          <TabsContent value="reset">
            <Card>
              <CardHeader>
                <CardTitle>{t('admin.resetPasswordTab')}</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    void handleResetPassword(e);
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <label
                      htmlFor="reset-member-select"
                      className="block text-sm font-medium text-ink"
                    >
                      {t('admin.resetTargetLabel')}
                    </label>
                    <select
                      id="reset-member-select"
                      value={selectedUserId}
                      onChange={(e) => {
                        setSelectedUserId(e.target.value);
                      }}
                      className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 py-2 text-sm text-ink dark:border-muted/60"
                    >
                      <option value="">-- {t('admin.resetTargetLabel')} --</option>
                      {(members ?? []).map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.persons?.full_name ?? member.id} ({member.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  <Input
                    type="password"
                    label={t('admin.tempPasswordLabel')}
                    value={tempPassword}
                    onChange={(e) => {
                      setTempPassword(e.target.value);
                    }}
                  />

                  {resetError ? (
                    <div
                      role="alert"
                      className="rounded-button border border-error bg-surface-alt px-3.5 py-2 text-sm font-medium text-ink"
                    >
                      {resetError}
                    </div>
                  ) : null}

                  <Button type="submit" loading={resetting}>
                    <Icon icon={KeyRound} size={16} />
                    {t('admin.resetButton')}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="duplicates">
            <DuplicateCheckTab />
          </TabsContent>

          <TabsContent value="public">
            <PublicContentTab />
          </TabsContent>

          <TabsContent value="ops">
            <StaffComplaintsBoardTab />
          </TabsContent>

          <TabsContent value="export">
            <AdminImportExportTab />
          </TabsContent>

          <TabsContent value="activity">
            <AdminActivityVersionTab />
          </TabsContent>

          <TabsContent value="security">
            <StaffSecuritySettingsTab />
          </TabsContent>
        </Tabs>
      )}
    </PageTransition>
  );
}
