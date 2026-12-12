import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, useToast } from '@/components/ui';
import { supabase } from '@/lib/supabase';

export function StaffSecuritySettingsTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [requireMfaDraft, setRequireMfaDraft] = useState<boolean | null>(null);
  const [idleMinutesDraft, setIdleMinutesDraft] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ['staff', 'security-settings'],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from('app_settings')
        .select('key, value')
        .in('key', ['require_staff_mfa', 'staff_idle_timeout_minutes']);
      if (error) throw error;
      return rows;
    },
  });

  const mfaRow = data?.find((r) => r.key === 'require_staff_mfa');
  const idleRow = data?.find((r) => r.key === 'staff_idle_timeout_minutes');
  const requireMfa = requireMfaDraft ?? (mfaRow?.value === true || mfaRow?.value === 'true');
  const idleMinutes =
    idleMinutesDraft ??
    (typeof idleRow?.value === 'number' || typeof idleRow?.value === 'string'
      ? String(idleRow.value)
      : '30');

  const saveMutation = useMutation({
    mutationFn: async () => {
      const parsedMinutes = Math.max(5, Math.min(240, Number.parseInt(idleMinutes, 10) || 30));
      const { error: err1 } = await supabase.from('app_settings').upsert({
        key: 'require_staff_mfa',
        value: requireMfa,
        is_public: false,
      });
      if (err1) throw err1;

      const { error: err2 } = await supabase.from('app_settings').upsert({
        key: 'staff_idle_timeout_minutes',
        value: parsedMinutes,
        is_public: false,
      });
      if (err2) throw err2;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['staff', 'security-settings'] });
      toast({ title: t('admin.securitySaved'), variant: 'success' });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('admin.securityTab')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <label className="flex items-center gap-3 text-sm font-medium text-ink">
          <input
            type="checkbox"
            checked={requireMfa}
            onChange={(e) => {
              setRequireMfaDraft(e.target.checked);
            }}
            className="h-4 w-4 accent-btn-primary"
          />
          <span>{t('admin.requireMfaLabel')}</span>
        </label>

        <Input
          type="number"
          min={5}
          max={240}
          label={t('admin.idleTimeoutLabel')}
          value={idleMinutes}
          onChange={(e) => {
            setIdleMinutesDraft(e.target.value);
          }}
        />

        <Button
          loading={saveMutation.isPending}
          onClick={() => {
            saveMutation.mutate();
          }}
        >
          {t('admin.saveSecurity')}
        </Button>
      </CardContent>
    </Card>
  );
}
