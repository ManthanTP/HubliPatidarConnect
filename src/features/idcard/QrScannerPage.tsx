import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { ArrowLeft, Camera, CheckCircle2, ScanLine, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { isNativeApp } from '@/lib/capacitor';
import { triggerLightHaptic } from '@/lib/haptics';
import { supabase } from '@/lib/supabase';

interface VerifyResult {
  valid: boolean;
  reason?: string;
  status?: string;
  full_name?: string;
  full_name_local?: string | null;
  group_name?: string;
  family_name?: string;
  photo_url?: string | null;
}

export function QrScannerPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const { toast } = useToast();

  const [manualToken, setManualToken] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);

  const verifyToken = async (rawToken: string) => {
    const clean = rawToken.trim();
    if (!clean) return;
    setVerifying(true);
    try {
      const { data, error } = await supabase.rpc('verify_member_token', { p_token: clean });
      if (error) {
        toast({ title: t('common.errorTitle'), description: error.message, variant: 'error' });
        return;
      }
      setResult(data as unknown as VerifyResult);
      void triggerLightHaptic(profile?.haptics_on ?? true);
    } finally {
      setVerifying(false);
    }
  };

  const handleNativeScan = async () => {
    try {
      const { camera } = await BarcodeScanner.requestPermissions();
      if (camera !== 'granted' && camera !== 'limited') {
        toast({ title: 'Camera permission required', variant: 'error' });
        return;
      }
      const { barcodes } = await BarcodeScanner.scan();
      const firstValue = barcodes[0]?.rawValue;
      if (firstValue) {
        setManualToken(firstValue);
        await verifyToken(firstValue);
      }
    } catch (err) {
      toast({
        title: t('common.errorTitle'),
        description: err instanceof Error ? err.message : 'Camera scan unavailable on web',
        variant: 'error',
      });
    }
  };

  return (
    <PageTransition className="mx-auto max-w-lg space-y-6">
      <SeoHead title={`${t('idCard.scanTitle')} | Hubli Patidar Connect`} noindex />

      <Link
        to="/app/id-card"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline dark:text-magenta"
      >
        <Icon icon={ArrowLeft} size={16} />
        {t('idCard.title')}
      </Link>

      <div className="flex items-center gap-2">
        <Icon icon={ScanLine} size={22} className="text-magenta" />
        <h1 className="text-2xl font-bold text-ink">{t('idCard.scanTitle')}</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('idCard.scanTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isNativeApp() ? (
            <Button
              className="w-full"
              onClick={() => {
                void handleNativeScan();
              }}
            >
              <Icon icon={Camera} size={16} />
              {t('idCard.scanCamera')}
            </Button>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verifyToken(manualToken);
            }}
            className="space-y-3"
          >
            <Input
              label={t('idCard.pasteToken')}
              value={manualToken}
              onChange={(e) => {
                setManualToken(e.target.value);
              }}
            />
            <Button type="submit" variant="outline" loading={verifying} className="w-full">
              {t('idCard.verifyManual')}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result ? (
        <Card className={result.valid ? 'border-success' : 'border-error'}>
          <CardContent className="p-5">
            {result.valid ? (
              <div className="flex items-center gap-4">
                <Avatar src={result.photo_url} name={result.full_name ?? 'Member'} size="lg" />
                <div className="space-y-1">
                  <Badge variant="success">
                    <Icon icon={CheckCircle2} size={13} />
                    {t('idCard.valid')}
                  </Badge>
                  <p className="text-lg font-bold text-ink">{result.full_name}</p>
                  {result.full_name_local ? (
                    <p className="text-xs text-muted">{result.full_name_local}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {result.group_name ? <Badge variant="brand">{result.group_name}</Badge> : null}
                    {result.status ? <Badge variant="neutral">{result.status}</Badge> : null}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-error dark:text-magenta">
                <Icon icon={XCircle} size={22} />
                <div>
                  <p className="font-bold">{t('idCard.invalid')}</p>
                  {result.reason ? <p className="text-xs">{result.reason}</p> : null}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </PageTransition>
  );
}
