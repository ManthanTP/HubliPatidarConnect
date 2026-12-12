import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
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
import { supabase } from '@/lib/supabase';

interface TotpFactor {
  id: string;
  status: string;
  friendly_name?: string;
}

export function StaffMfaSection() {
  const { t } = useTranslation();
  const { aal, refreshProfile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [enrolling, setEnrolling] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: factors = [] } = useQuery<TotpFactor[]>({
    queryKey: ['staff', 'mfa-factors'],
    queryFn: async () => {
      const { data, error: listErr } = await supabase.auth.mfa.listFactors();
      if (listErr) return [];
      return data.totp;
    },
  });

  const verifiedFactor = factors.find((f) => f.status === 'verified');

  const handleStartEnroll = async () => {
    setError(null);
    setBusy(true);
    try {
      const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Hubli Patidar Connect Staff',
      });
      if (enrollErr) {
        setError(enrollErr.message);
        return;
      }
      setEnrolling({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCode = async (factorId: string) => {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError(t('staff.mfaVerifyPrompt'));
      return;
    }
    setBusy(true);
    try {
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: code.trim(),
      });
      if (verifyErr) {
        setError(verifyErr.message);
        return;
      }
      setEnrolling(null);
      setCode('');
      await queryClient.invalidateQueries({ queryKey: ['staff', 'mfa-factors'] });
      await refreshProfile();
      toast({ title: t('staff.mfaEnabled'), variant: 'success' });
    } finally {
      setBusy(false);
    }
  };

  const handleUnenroll = async (factorId: string) => {
    setError(null);
    setBusy(true);
    try {
      const { error: unenrollErr } = await supabase.auth.mfa.unenroll({ factorId });
      if (unenrollErr) {
        setError(unenrollErr.message);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['staff', 'mfa-factors'] });
      await refreshProfile();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon icon={ShieldCheck} size={20} className="text-magenta" />
            <CardTitle>{t('staff.mfaTitle')}</CardTitle>
          </div>
          {verifiedFactor ? <Badge variant="success">{t('staff.mfaEnabled')}</Badge> : null}
        </div>
        <p className="mt-1 text-sm text-muted">{t('staff.mfaSubtitle')}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {verifiedFactor && aal !== 'aal2' ? (
          <div className="space-y-3 rounded-tile border border-border bg-bg p-4">
            <p className="text-sm font-medium text-ink">{t('staff.mfaVerifyPrompt')}</p>
            <Input
              label={t('staff.mfaCodeLabel')}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
              }}
              inputMode="numeric"
              maxLength={6}
            />
            <Button
              loading={busy}
              onClick={() => {
                void handleVerifyCode(verifiedFactor.id);
              }}
            >
              {t('staff.mfaVerifyButton')}
            </Button>
          </div>
        ) : null}

        {enrolling ? (
          <div className="space-y-3 rounded-tile border border-border bg-bg p-4">
            <img
              src={enrolling.qrCode}
              alt="TOTP QR code"
              className="mx-auto h-40 w-40 rounded-button bg-surface p-2"
            />
            <p className="break-all text-center font-mono text-xs text-muted">{enrolling.secret}</p>
            <Input
              label={t('staff.mfaCodeLabel')}
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
              }}
              inputMode="numeric"
              maxLength={6}
            />
            <div className="flex gap-2">
              <Button
                loading={busy}
                onClick={() => {
                  void handleVerifyCode(enrolling.factorId);
                }}
              >
                {t('staff.mfaVerifyButton')}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setEnrolling(null);
                  setCode('');
                }}
              >
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        ) : !verifiedFactor ? (
          <Button
            variant="outline"
            loading={busy}
            onClick={() => {
              void handleStartEnroll();
            }}
          >
            {t('staff.mfaEnroll')}
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            loading={busy}
            onClick={() => {
              void handleUnenroll(verifiedFactor.id);
            }}
          >
            {t('staff.mfaDisable')}
          </Button>
        )}

        {error ? (
          <p role="alert" className="text-xs font-medium text-error dark:text-magenta">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
