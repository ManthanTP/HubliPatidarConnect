import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, MessageSquareReply, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardSkeleton,
  CardTitle,
  EmptyState,
  Input,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type ComplaintStatus = Database['public']['Enums']['complaint_status'];

export function StaffComplaintsBoardTab() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [replyTextById, setReplyTextById] = useState<Record<string, string>>({});
  const [statusById, setStatusById] = useState<Record<string, ComplaintStatus>>({});

  const { data: complaints, isLoading: compLoading } = useQuery({
    queryKey: ['staff', 'complaints-list'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('staff_list_complaints', { p_limit: 50 });
      if (error) throw error;
      return data;
    },
  });

  const { data: pendingBoard, isLoading: boardLoading } = useQuery({
    queryKey: ['staff', 'pending-board-posts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('board_posts')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const replyComplaintMutation = useMutation({
    mutationFn: async (complaintId: string) => {
      const nextStatus = statusById[complaintId] ?? 'in_review';
      const reply = replyTextById[complaintId] ?? '';
      const { error } = await supabase.rpc('staff_reply_complaint', {
        p_complaint_id: complaintId,
        p_status: nextStatus,
        p_reply: reply || undefined,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['staff', 'complaints-list'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const reviewBoardMutation = useMutation({
    mutationFn: async ({ postId, status }: { postId: string; status: 'approved' | 'rejected' }) => {
      const { error } = await supabase
        .from('board_posts')
        .update({ status, reviewed_by: user?.id ?? null })
        .eq('id', postId);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['staff', 'pending-board-posts'] });
      await queryClient.invalidateQueries({ queryKey: ['board-posts'] });
    },
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('complaints.title')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {compLoading ? (
            <CardSkeleton />
          ) : !complaints || complaints.length === 0 ? (
            <EmptyState title={t('complaints.emptyTitle')} />
          ) : (
            complaints.map((c) => (
              <div
                key={c.id}
                className="space-y-2 rounded-button border border-border bg-surface-alt p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">{c.type}</Badge>
                    <Badge variant="neutral">{c.status}</Badge>
                    <span className="text-xs font-semibold text-magenta">{c.author_name}</span>
                  </div>
                  <span className="text-xs text-muted">
                    {new Date(c.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="font-semibold text-ink">{c.subject}</p>
                <p className="text-sm text-ink">{c.message}</p>
                <div className="grid gap-2 pt-2 sm:grid-cols-3">
                  <select
                    aria-label="Complaint status"
                    value={statusById[c.id] ?? c.status}
                    onChange={(e) => {
                      setStatusById((prev) => ({
                        ...prev,
                        [c.id]: e.target.value as ComplaintStatus,
                      }));
                    }}
                    className="min-h-[40px] rounded-button border border-border bg-surface px-2 text-xs text-ink"
                  >
                    <option value="open">open</option>
                    <option value="in_review">in_review</option>
                    <option value="resolved">resolved</option>
                  </select>
                  <Input
                    placeholder={t('complaints.replyLabel')}
                    value={replyTextById[c.id] ?? c.manager_reply ?? ''}
                    onChange={(e) => {
                      setReplyTextById((prev) => ({ ...prev, [c.id]: e.target.value }));
                    }}
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      replyComplaintMutation.mutate(c.id);
                    }}
                  >
                    <Icon icon={MessageSquareReply} size={14} />
                    {t('common.save')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('board.title')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {boardLoading ? (
            <CardSkeleton />
          ) : !pendingBoard || pendingBoard.length === 0 ? (
            <EmptyState title={t('admin.noPendingTitle')} />
          ) : (
            pendingBoard.map((post) => (
              <div
                key={post.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-button border border-border bg-surface-alt p-4"
              >
                <div className="space-y-1">
                  <Badge variant="brand">{post.type}</Badge>
                  <p className="font-semibold text-ink">{post.title}</p>
                  <p className="text-xs text-muted">{post.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      reviewBoardMutation.mutate({ postId: post.id, status: 'approved' });
                    }}
                  >
                    <Icon icon={Check} size={14} />
                    {t('admin.approve')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      reviewBoardMutation.mutate({ postId: post.id, status: 'rejected' });
                    }}
                  >
                    <Icon icon={X} size={14} />
                    {t('admin.reject')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
