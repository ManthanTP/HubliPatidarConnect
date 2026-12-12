import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { PreferencesBar } from '@/components/PreferencesBar';
import { SeoHead } from '@/components/SeoHead';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  PageTransition,
  useToast,
} from '@/components/ui';
import { WelcomeTourDialog } from '@/features/app/WelcomeTourDialog';
import { useAuth } from '@/features/auth/authHooks';
import { StaffMfaSection } from '@/features/staff/StaffMfaSection';
import { BLOOD_GROUPS } from '@/lib/communityData';
import { supabase } from '@/lib/supabase';

export function SettingsPage() {
  const { t } = useTranslation();
  const { profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [staffCode, setStaffCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState(false);

  const [hidePhoneDraft, setHidePhoneDraft] = useState<boolean | null>(null);
  const [bloodGroupDraft, setBloodGroupDraft] = useState<string | null>(null);
  const [isBloodDonorDraft, setIsBloodDonorDraft] = useState<boolean | null>(null);
  const [hapticsDraft, setHapticsDraft] = useState<boolean | null>(null);
  const [remindersDraft, setRemindersDraft] = useState<boolean | null>(null);
  const [savingMemberPrefs, setSavingMemberPrefs] = useState(false);
  const [replayTourOpen, setReplayTourOpen] = useState(false);

  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';

  const { data: personPrefs } = useQuery({
    queryKey: ['settings-person-prefs', profile?.person_id],
    enabled: Boolean(profile?.person_id),
    queryFn: async () => {
      if (!profile?.person_id) return null;
      const [cRes, pRes] = await Promise.all([
        supabase
          .from('person_contacts')
          .select('hide_phone')
          .eq('person_id', profile.person_id)
          .maybeSingle(),
        supabase
          .from('persons')
          .select('blood_group, is_blood_donor')
          .eq('id', profile.person_id)
          .maybeSingle(),
      ]);
      if (cRes.error) throw cRes.error;
      if (pRes.error) throw pRes.error;
      return {
        hidePhone: cRes.data?.hide_phone ?? false,
        bloodGroup: pRes.data?.blood_group ?? '',
        isBloodDonor: pRes.data?.is_blood_donor ?? false,
      };
    },
  });

  const hidePhone = hidePhoneDraft ?? personPrefs?.hidePhone ?? false;
  const bloodGroup = bloodGroupDraft ?? personPrefs?.bloodGroup ?? '';
  const isBloodDonor = isBloodDonorDraft ?? personPrefs?.isBloodDonor ?? false;
  const hapticsOn = hapticsDraft ?? profile?.haptics_on ?? true;
  const remindersOn = remindersDraft ?? profile?.reminders_on ?? true;

  const handleSaveMemberPrefs = async () => {
    if (!profile) return;
    setSavingMemberPrefs(true);
    try {
      const updates: Array<PromiseLike<{ error: { message: string } | null }>> = [
        supabase
          .from('profiles')
          .update({ haptics_on: hapticsOn, reminders_on: remindersOn })
          .eq('id', profile.id),
      ];
      if (profile.person_id) {
        updates.push(
          supabase
            .from('person_contacts')
            .update({ hide_phone: hidePhone })
            .eq('person_id', profile.person_id),
          supabase
            .from('persons')
            .update({ blood_group: bloodGroup || null, is_blood_donor: isBloodDonor })
            .eq('id', profile.person_id),
        );
      }
      const results = await Promise.all(updates);
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) {
        toast({ title: t('common.errorTitle'), description: firstErr.message, variant: 'error' });
        return;
      }
      await refreshProfile();
      await queryClient.invalidateQueries({ queryKey: ['settings-person-prefs'] });
      toast({ title: t('profile.saveSuccess'), variant: 'success' });
    } finally {
      setSavingMemberPrefs(false);
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError(null);
    const trimmed = staffCode.trim().toUpperCase();
    if (!trimmed) return;

    setRedeeming(true);
    try {
      const { error } = await supabase.rpc('redeem_staff_code', { p_code: trimmed });
      if (error) {
        setCodeError(error.message);
        return;
      }
      setStaffCode('');
      await refreshProfile();
      toast({ title: t('staff.redeemSuccess'), variant: 'success' });
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <PageTransition className="mx-auto max-w-2xl space-y-6">
      <SeoHead title={`${t('nav.settings')} | Hubli Patidar Connect`} noindex />

      <h1 className="text-2xl font-bold text-ink">{t('nav.settings')}</h1>

      <Card>
        <CardHeader>
          <CardTitle>{t('nav.settings')}</CardTitle>
        </CardHeader>
        <CardContent>
          <PreferencesBar showFontScale />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('profile.title')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {profile?.person_id ? (
            <>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={hidePhone}
                  onChange={(e) => {
                    setHidePhoneDraft(e.target.checked);
                  }}
                  className="h-4 w-4 accent-magenta"
                />
                <span>{t('preferences.hidePhone')}</span>
              </label>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-blood-group"
                  className="block text-sm font-medium text-ink"
                >
                  {t('directory.bloodGroup')}
                </label>
                <select
                  id="settings-blood-group"
                  value={bloodGroup}
                  onChange={(e) => {
                    setBloodGroupDraft(e.target.value);
                  }}
                  className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
                >
                  <option value="">—</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={isBloodDonor}
                  onChange={(e) => {
                    setIsBloodDonorDraft(e.target.checked);
                  }}
                  className="h-4 w-4 accent-magenta"
                />
                <span>{t('directory.bloodDonor')}</span>
              </label>
            </>
          ) : null}

          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={hapticsOn}
              onChange={(e) => {
                setHapticsDraft(e.target.checked);
              }}
              className="h-4 w-4 accent-magenta"
            />
            <span>{t('preferences.haptics')}</span>
          </label>

          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={remindersOn}
              onChange={(e) => {
                setRemindersDraft(e.target.checked);
              }}
              className="h-4 w-4 accent-magenta"
            />
            <span>{t('preferences.reminders')}</span>
          </label>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              loading={savingMemberPrefs}
              onClick={() => {
                void handleSaveMemberPrefs();
              }}
            >
              {t('common.save')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setReplayTourOpen(true);
              }}
            >
              <Icon icon={Sparkles} size={14} className="text-magenta" />
              {t('tour.replay')}
            </Button>
          </div>
        </CardContent>
      </Card>

      <WelcomeTourDialog
        open={replayTourOpen}
        onComplete={() => {
          setReplayTourOpen(false);
        }}
      />

      {isStaff ? <StaffMfaSection /> : null}

      {profile?.role === 'user' ? (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Icon icon={KeyRound} size={18} className="text-magenta" />
              <CardTitle>{t('staff.haveCodeTitle')}</CardTitle>
            </div>
            <p className="mt-1 text-sm text-muted">{t('staff.haveCodeSubtitle')}</p>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                void handleRedeemCode(e);
              }}
              className="space-y-3"
            >
              <Input
                label={t('staff.haveCodeTitle')}
                placeholder={t('staff.codePlaceholder')}
                value={staffCode}
                onChange={(e) => {
                  setStaffCode(e.target.value);
                }}
                error={codeError ?? undefined}
              />
              <Button type="submit" loading={redeeming}>
                {t('staff.redeemButton')}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </PageTransition>
  );
}
