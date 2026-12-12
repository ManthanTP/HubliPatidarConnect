import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Smartphone } from 'lucide-react';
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
  Input,
  useToast,
} from '@/components/ui';
import { supabase } from '@/lib/supabase';

export function AdminActivityVersionTab() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [entityFilter, setEntityFilter] = useState('');
  const [minVerDraft, setMinVerDraft] = useState<string | null>(null);
  const [latestVerDraft, setLatestVerDraft] = useState<string | null>(null);
  const [apkUrlDraft, setApkUrlDraft] = useState<string | null>(null);
  const [messageDraft, setMessageDraft] = useState<string | null>(null);

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ['admin', 'audit-log', entityFilter],
    queryFn: async () => {
      let query = supabase
        .from('audit_log')
        .select('id, actor_id, action, entity, entity_id, created_at')
        .order('created_at', { ascending: false })
        .limit(50);
      if (entityFilter.trim()) {
        query = query.ilike('entity', `%${entityFilter.trim()}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: versionSettings } = useQuery({
    queryKey: ['admin', 'app-version-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_settings')
        .select('key, value')
        .in('key', ['min_version', 'latest_version', 'apk_url', 'update_message']);
      if (error) throw error;
      return new Map(data.map((r) => [r.key, typeof r.value === 'string' ? r.value : '']));
    },
  });

  const minVersion = minVerDraft ?? versionSettings?.get('min_version') ?? '0.1.0';
  const latestVersion = latestVerDraft ?? versionSettings?.get('latest_version') ?? '0.1.0';
  const apkUrl = apkUrlDraft ?? versionSettings?.get('apk_url') ?? '';
  const updateMessage = messageDraft ?? versionSettings?.get('update_message') ?? '';

  const saveVersionMutation = useMutation({
    mutationFn: async () => {
      const entries = [
        { key: 'min_version', value: minVersion.trim(), is_public: true },
        { key: 'latest_version', value: latestVersion.trim(), is_public: true },
        { key: 'apk_url', value: apkUrl.trim(), is_public: true },
        { key: 'update_message', value: updateMessage.trim(), is_public: true },
      ];
      for (const item of entries) {
        const { error } = await supabase.from('app_settings').upsert(item);
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'app-version-settings'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Icon icon={Smartphone} size={18} className="text-magenta" />
            <CardTitle>{t('tools.appVersionTitle')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveVersionMutation.mutate();
            }}
            className="grid gap-3 sm:grid-cols-2"
          >
            <Input
              label="Minimum Required Version"
              value={minVersion}
              onChange={(e) => {
                setMinVerDraft(e.target.value);
              }}
            />
            <Input
              label="Latest Version"
              value={latestVersion}
              onChange={(e) => {
                setLatestVerDraft(e.target.value);
              }}
            />
            <Input
              label="Android APK Release URL"
              value={apkUrl}
              onChange={(e) => {
                setApkUrlDraft(e.target.value);
              }}
            />
            <Input
              label="Update Message"
              value={updateMessage}
              onChange={(e) => {
                setMessageDraft(e.target.value);
              }}
            />
            <div className="sm:col-span-2">
              <Button type="submit" size="sm" loading={saveVersionMutation.isPending}>
                {t('common.save')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Icon icon={Activity} size={18} className="text-magenta" />
              <CardTitle>{t('tools.auditLogTitle')}</CardTitle>
            </div>
            <div className="w-48">
              <Input
                placeholder="Filter entity..."
                value={entityFilter}
                onChange={(e) => {
                  setEntityFilter(e.target.value);
                }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {logsLoading ? (
            <CardSkeleton />
          ) : (
            (logs ?? []).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-button border border-border bg-surface-alt px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand">{entry.action}</Badge>
                  <span className="font-semibold text-ink">{entry.entity}</span>
                  {entry.entity_id ? <span className="text-muted">{entry.entity_id}</span> : null}
                </div>
                <span className="text-muted">{new Date(entry.created_at).toLocaleString()}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
