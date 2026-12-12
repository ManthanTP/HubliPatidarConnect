import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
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
  Input,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { triggerPublicSiteRebuild } from '@/lib/deployHook';
import { supabase } from '@/lib/supabase';

export function PublicContentTab() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [textEn, setTextEn] = useState('');
  const [textGu, setTextGu] = useState('');
  const [textHi, setTextHi] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [rebuilding, setRebuilding] = useState(false);

  const { data: banners } = useQuery({
    queryKey: ['staff-banners'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('banners')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });

  const { data: committeePosts } = useQuery({
    queryKey: ['staff-committee-visibility'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('group_posts')
        .select('id, group_id, post_title, is_public, person_id')
        .order('sort_order')
        .limit(50);
      if (error) throw error;
      const personIds = [...new Set(data.map((p) => p.person_id))];
      const nameMap = new Map<string, string>();
      if (personIds.length > 0) {
        const { data: people } = await supabase
          .from('persons')
          .select('id, full_name')
          .in('id', personIds);
        for (const p of people ?? []) {
          nameMap.set(p.id, p.full_name);
        }
      }
      return data.map((row) => ({
        ...row,
        personName: nameMap.get(row.person_id) ?? row.person_id,
      }));
    },
  });

  const createBannerMutation = useMutation({
    mutationFn: async () => {
      if (!textEn.trim() || !startsAt || !endsAt) {
        throw new Error('Banner text and date range are required');
      }
      const { error } = await supabase.from('banners').insert({
        text_en: textEn.trim(),
        text_gu: textGu.trim() || textEn.trim(),
        text_hi: textHi.trim() || textEn.trim(),
        starts_at: new Date(startsAt).toISOString(),
        ends_at: new Date(endsAt).toISOString(),
        is_active: true,
        created_by: user?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setTextEn('');
      setTextGu('');
      setTextHi('');
      setStartsAt('');
      setEndsAt('');
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['staff-banners'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const deleteBannerMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('banners').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['staff-banners'] });
    },
  });

  const togglePostPublicMutation = useMutation({
    mutationFn: async ({ id, isPublic }: { id: string; isPublic: boolean }) => {
      const { error } = await supabase
        .from('group_posts')
        .update({ is_public: isPublic })
        .eq('id', id);
      if (error) throw error;
      await triggerPublicSiteRebuild();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['staff-committee-visibility'] });
      toast({ title: t('common.save'), variant: 'success' });
    },
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Icon icon={Globe} size={18} className="text-magenta" />
              <CardTitle>{t('events.isPublic')}</CardTitle>
            </div>
            <Button
              size="sm"
              loading={rebuilding}
              onClick={() => {
                setRebuilding(true);
                void triggerPublicSiteRebuild().finally(() => {
                  setRebuilding(false);
                  toast({ title: t('common.save'), variant: 'success' });
                });
              }}
            >
              <Icon icon={RefreshCw} size={14} />
              Trigger Public Site Rebuild
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {(committeePosts ?? []).map((post) => (
            <div
              key={post.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-button border border-border bg-surface-alt p-3"
            >
              <div>
                <p className="text-sm font-semibold text-ink">{post.personName}</p>
                <p className="text-xs text-muted">
                  {post.post_title} — {post.group_id}
                </p>
              </div>
              <Button
                size="sm"
                variant={post.is_public ? 'primary' : 'outline'}
                onClick={() => {
                  togglePostPublicMutation.mutate({ id: post.id, isPublic: !post.is_public });
                }}
              >
                {post.is_public ? 'Public: ON' : 'Public: OFF'}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Icon icon={Sparkles} size={18} className="text-gold" />
            <CardTitle>Festival Banners</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createBannerMutation.mutate();
            }}
            className="grid gap-3 sm:grid-cols-2"
          >
            <Input
              label="Banner Text (EN)"
              value={textEn}
              onChange={(e) => {
                setTextEn(e.target.value);
              }}
              required
            />
            <Input
              label="Banner Text (GU)"
              value={textGu}
              onChange={(e) => {
                setTextGu(e.target.value);
              }}
            />
            <Input
              label="Banner Text (HI)"
              value={textHi}
              onChange={(e) => {
                setTextHi(e.target.value);
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="datetime-local"
                label={t('events.startsAt')}
                value={startsAt}
                onChange={(e) => {
                  setStartsAt(e.target.value);
                }}
                required
              />
              <Input
                type="datetime-local"
                label={t('events.endsAt')}
                value={endsAt}
                onChange={(e) => {
                  setEndsAt(e.target.value);
                }}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" size="sm" loading={createBannerMutation.isPending}>
                <Icon icon={Plus} size={15} />
                Add Festival Banner
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            {(banners ?? []).map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-button border border-border bg-surface-alt p-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{b.text_en}</p>
                  <Badge variant="neutral">
                    {new Date(b.starts_at).toLocaleDateString()} –{' '}
                    {new Date(b.ends_at).toLocaleDateString()}
                  </Badge>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Delete banner"
                  onClick={() => {
                    deleteBannerMutation.mutate(b.id);
                  }}
                >
                  <Icon icon={Trash2} size={14} />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
