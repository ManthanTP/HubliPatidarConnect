import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Plus, Share2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  CardSkeleton,
  useToast,
} from '@/components/ui';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type InviteRow = Database['public']['Tables']['staff_invites']['Row'];

interface CreatedInvite {
  id: string;
  code: string;
  expires_at: string;
  note: string | null;
}

function getInviteStatus(row: InviteRow): 'active' | 'used' | 'expired' | 'revoked' {
  if (row.used_at) return 'used';
  if (row.revoked_at) return 'revoked';
  if (new Date(row.expires_at).getTime() <= Date.now()) return 'expired';
  return 'active';
}

export function StaffInvitesTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [note, setNote] = useState('');
  const [createdInvite, setCreatedInvite] = useState<CreatedInvite | null>(null);

  const {
    data: invites,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['staff', 'invites'],
    queryFn: async () => {
      const { data, error: qErr } = await supabase
        .from('staff_invites')
        .select('*')
        .order('created_at', { ascending: false });
      if (qErr) throw qErr;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data, error: rpcErr } = await supabase.rpc('create_staff_invite', {
        p_note: note.trim() || undefined,
        p_expires_hours: 48,
      });
      if (rpcErr) throw rpcErr;
      return data as unknown as CreatedInvite;
    },
    onSuccess: async (created) => {
      setNote('');
      setCreatedInvite(created);
      await queryClient.invalidateQueries({ queryKey: ['staff', 'invites'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (inviteId: string) => {
      const { error: rpcErr } = await supabase.rpc('revoke_staff_invite', {
        p_invite_id: inviteId,
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['staff', 'invites'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast({ title: t('admin.copiedCode'), variant: 'success' });
    } catch {
      // Fallback
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.invitesTab')}</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="flex flex-wrap items-end gap-3"
          >
            <div className="min-w-[220px] flex-1">
              <Input
                label={t('admin.inviteNoteLabel')}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                }}
              />
            </div>
            <Button type="submit" loading={createMutation.isPending}>
              <Icon icon={Plus} size={16} />
              {t('admin.generateInvite')}
            </Button>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <CardSkeleton />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Failed to load invites'}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : !invites || invites.length === 0 ? (
        <EmptyState title={t('admin.invitesTab')} description={t('admin.inviteGeneratedWarn')} />
      ) : (
        <div className="space-y-3">
          {invites.map((invite) => {
            const status = getInviteStatus(invite);
            return (
              <Card key={invite.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-ink">
                      {invite.note ?? 'Manager Invite'} ({invite.target_role})
                    </p>
                    <p className="text-xs text-muted">
                      Expires: {new Date(invite.expires_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        status === 'active'
                          ? 'success'
                          : status === 'used'
                            ? 'brand'
                            : status === 'revoked'
                              ? 'error'
                              : 'neutral'
                      }
                    >
                      {status === 'active'
                        ? t('admin.inviteActive')
                        : status === 'used'
                          ? t('admin.inviteUsed')
                          : status === 'revoked'
                            ? t('admin.inviteRevoked')
                            : t('admin.inviteExpired')}
                    </Badge>
                    {status === 'active' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={revokeMutation.isPending}
                        onClick={() => {
                          revokeMutation.mutate(invite.id);
                        }}
                      >
                        <Icon icon={Trash2} size={14} />
                        {t('admin.revoke')}
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(createdInvite)}
        onOpenChange={(open) => {
          if (!open) setCreatedInvite(null);
        }}
        title={t('admin.inviteGeneratedTitle')}
        description={t('admin.inviteGeneratedWarn')}
      >
        {createdInvite ? (
          <div className="space-y-4">
            <div className="rounded-tile border border-border bg-surface-alt p-4 text-center">
              <p className="font-mono text-xl font-bold text-ink">{createdInvite.code}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                className="flex-1"
                onClick={() => {
                  void handleCopy(createdInvite.code);
                }}
              >
                <Icon icon={Copy} size={16} />
                {t('admin.copyCode')}
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Hubli Patidar Connect manager invite code (expires in 48h): ${createdInvite.code}`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon icon={Share2} size={16} />
                  {t('admin.shareWhatsapp')}
                </a>
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
