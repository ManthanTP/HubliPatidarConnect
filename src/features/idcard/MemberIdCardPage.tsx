import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { RefreshCw, ScanLine, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  ErrorState,
  PageTransition,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { triggerLightHaptic } from '@/lib/haptics';
import { supabase } from '@/lib/supabase';

interface IssuedQrPayload {
  token: string;
  expires_at: string;
}

export function MemberIdCardPage() {
  const { t } = useTranslation();
  const { profile, family } = useAuth();
  const [personInfo, setPersonInfo] = useState<{
    fullName: string;
    fullNameLocal: string | null;
    groupName: string;
    photoUrl: string | null;
  } | null>(null);

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';

  const {
    data: qrData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['member-qr-token', profile?.id],
    enabled: Boolean(profile?.id),
    refetchInterval: 270_000, // Auto-refresh every 4.5 min (before 5-min expiry)
    queryFn: async () => {
      const { data: raw, error: rpcErr } = await supabase.rpc('issue_member_qr_token');
      if (rpcErr) throw rpcErr;
      const payload = raw as unknown as IssuedQrPayload;
      const qrSvgUrl = await QRCode.toDataURL(payload.token, {
        width: 240,
        margin: 2,
        color: {
          dark: '#2A0B1B',
          light: '#FFFFFF',
        },
      });
      return { qrSvgUrl, expiresAt: payload.expires_at };
    },
  });

  useEffect(() => {
    if (!profile?.person_id) return;
    let active = true;
    void supabase
      .from('persons')
      .select('full_name, full_name_local, group_id, photo_url')
      .eq('id', profile.person_id)
      .maybeSingle()
      .then(async ({ data: p }) => {
        if (!active || !p) return;
        let groupName = '';
        if (p.group_id) {
          const { data: grp } = await supabase
            .from('groups')
            .select('name_en')
            .eq('id', p.group_id)
            .maybeSingle();
          groupName = grp?.name_en ?? '';
        }
        setPersonInfo({
          fullName: p.full_name,
          fullNameLocal: p.full_name_local,
          groupName,
          photoUrl: p.photo_url,
        });
      });
    return () => {
      active = false;
    };
  }, [profile?.person_id]);

  return (
    <PageTransition className="mx-auto max-w-md space-y-6">
      <SeoHead title={`${t('idCard.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-ink">{t('idCard.title')}</h1>
        {isStaff ? (
          <Button asChild size="sm" variant="outline">
            <Link to="/app/scan">
              <Icon icon={ScanLine} size={15} />
              {t('idCard.scanTitle')}
            </Link>
          </Button>
        ) : null}
      </div>

      <p className="text-xs text-muted">{t('idCard.subtitle')}</p>

      {error ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Failed to issue ID QR'}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <Card elevated className="overflow-hidden border-2 border-gold">
          <div className="bg-brand px-5 py-4 text-on-brand">
            <div className="flex items-center justify-between gap-2">
              <BrandLogo variant="horizontal" surface="dark" className="h-9 w-auto" />
              <Badge variant="warning" className="bg-surface text-ink">
                <Icon icon={ShieldCheck} size={12} className="text-magenta" />
                {profile?.status ?? 'approved'}
              </Badge>
            </div>
          </div>

          <CardContent className="space-y-5 p-6 text-center">
            <div className="flex flex-col items-center gap-2">
              <Avatar
                src={personInfo?.photoUrl}
                name={personInfo?.fullName ?? 'Samaj Member'}
                size="lg"
              />
              <h2 className="text-xl font-bold text-ink">
                {personInfo?.fullName ?? 'Samaj Member'}
              </h2>
              {personInfo?.fullNameLocal ? (
                <p className="text-sm text-muted">{personInfo.fullNameLocal}</p>
              ) : null}
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                {family ? <Badge variant="neutral">{family.name}</Badge> : null}
                {personInfo?.groupName ? (
                  <Badge variant="brand">{personInfo.groupName}</Badge>
                ) : null}
              </div>
            </div>

            {/* White QR background container preserves camera readability in both light and dark themes */}
            <div className="mx-auto inline-flex flex-col items-center rounded-card border border-border bg-[#FFFFFF] p-4 shadow-brand-sm">
              {isLoading || !qrData?.qrSvgUrl ? (
                <div className="flex h-[220px] w-[220px] items-center justify-center text-xs text-muted">
                  {t('common.loading')}
                </div>
              ) : (
                <img
                  src={qrData.qrSvgUrl}
                  alt="Signed Member Verification QR Code"
                  className="h-[220px] w-[220px]"
                />
              )}
            </div>

            {qrData?.expiresAt ? (
              <p className="text-xs text-muted">
                {t('idCard.expiresIn')}: {new Date(qrData.expiresAt).toLocaleTimeString()}
              </p>
            ) : null}

            <Button
              size="sm"
              variant="outline"
              loading={isFetching}
              onClick={() => {
                void triggerLightHaptic(profile?.haptics_on ?? true);
                void refetch();
              }}
            >
              <Icon icon={RefreshCw} size={14} />
              {t('idCard.refreshQr')}
            </Button>
          </CardContent>
        </Card>
      )}
    </PageTransition>
  );
}
