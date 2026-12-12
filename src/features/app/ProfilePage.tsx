import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, User } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardSkeleton,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  PageTransition,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { BLOOD_GROUPS } from '@/lib/communityData';
import type { Database } from '@/lib/database.types';
import { compressAvatar } from '@/lib/imageCompression';
import { supabase } from '@/lib/supabase';

type PersonRow = Database['public']['Tables']['persons']['Row'];

interface ContactSubset {
  phone: string | null;
  email: string | null;
  hide_phone: boolean;
}

function ProfileFormCard({
  person,
  contact,
  userId,
  familyLabel,
}: {
  person: PersonRow;
  contact: ContactSubset | null;
  userId: string | undefined;
  familyLabel: string;
}) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [fullNameLocal, setFullNameLocal] = useState(person.full_name_local ?? '');
  const [area, setArea] = useState(person.area ?? '');
  const [occupation, setOccupation] = useState(person.occupation ?? '');
  const [bloodGroup, setBloodGroup] = useState(person.blood_group ?? '');
  const [isBloodDonor, setIsBloodDonor] = useState(person.is_blood_donor);
  const [email, setEmail] = useState(contact?.email ?? '');
  const [hidePhone, setHidePhone] = useState(contact?.hide_phone ?? false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(person.photo_url);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handlePhotoUpload = async (file: File) => {
    if (!userId) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressAvatar(file);
      const path = `${userId}/avatar.webp`;
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(path, compressed.blob, {
          contentType: 'image/webp',
          upsert: true,
        });
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
      const cacheBustedUrl = `${urlData.publicUrl}?t=${String(Date.now())}`;
      const { error: updateErr } = await supabase
        .from('persons')
        .update({ photo_url: cacheBustedUrl })
        .eq('id', person.id);
      if (updateErr) throw updateErr;
      setPhotoUrl(cacheBustedUrl);
      toast({ title: t('profile.saveSuccess'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['my-profile-person'] });
    } catch (err) {
      toast({
        title: t('common.errorTitle'),
        description: err instanceof Error ? err.message : 'Upload failed',
        variant: 'error',
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const [{ error: pErr }, { error: cErr }] = await Promise.all([
        supabase
          .from('persons')
          .update({
            full_name_local: fullNameLocal.trim() || null,
            area: area.trim() || null,
            occupation: occupation.trim() || null,
            blood_group: bloodGroup || null,
            is_blood_donor: isBloodDonor,
          })
          .eq('id', person.id),
        supabase
          .from('person_contacts')
          .update({
            email: email.trim() || null,
            hide_phone: hidePhone,
          })
          .eq('person_id', person.id),
      ]);
      if (pErr) throw pErr;
      if (cErr) throw cErr;
    },
    onSuccess: async () => {
      toast({ title: t('profile.saveSuccess'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['my-profile-person'] });
      await queryClient.invalidateQueries({ queryKey: ['members-directory'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar src={photoUrl} name={person.full_name} size="lg" />
          <div>
            <CardTitle>{person.full_name}</CardTitle>
            {familyLabel ? <p className="text-xs text-muted">{familyLabel}</p> : null}
            <div className="mt-2">
              <label
                htmlFor="profile-avatar-upload"
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-button border border-border bg-surface-alt px-3 py-1.5 text-xs font-semibold text-ink hover:border-magenta"
              >
                <Icon icon={Upload} size={14} />
                {uploadingPhoto ? t('common.loading') : t('profile.uploadPhoto')}
              </label>
              <input
                id="profile-avatar-upload"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handlePhotoUpload(file);
                }}
              />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input
            label={t('auth.fullNameLocalLabel')}
            value={fullNameLocal}
            onChange={(e) => {
              setFullNameLocal(e.target.value);
            }}
          />
          <Input
            label={t('directory.area')}
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
            }}
          />
          <Input
            label={t('directory.occupation')}
            value={occupation}
            onChange={(e) => {
              setOccupation(e.target.value);
            }}
          />
          <Input
            label={t('auth.emailLabel')}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
          />

          <div className="space-y-1.5">
            <label htmlFor="profile-blood" className="block text-sm font-medium text-ink">
              {t('directory.bloodGroup')}
            </label>
            <select
              id="profile-blood"
              value={bloodGroup}
              onChange={(e) => {
                setBloodGroup(e.target.value);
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
                setIsBloodDonor(e.target.checked);
              }}
              className="h-4 w-4 accent-magenta"
            />
            <span>{t('directory.bloodDonor')}</span>
          </label>

          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={hidePhone}
              onChange={(e) => {
                setHidePhone(e.target.checked);
              }}
              className="h-4 w-4 accent-magenta"
            />
            <span>{t('preferences.hidePhone')}</span>
          </label>

          <Button type="submit" loading={saveMutation.isPending}>
            {t('common.save')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { user, profile, family } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['my-profile-person', profile?.person_id],
    enabled: Boolean(profile?.person_id),
    queryFn: async () => {
      if (!profile?.person_id) return null;
      const [{ data: person, error: pErr }, { data: contact, error: cErr }] = await Promise.all([
        supabase.from('persons').select('*').eq('id', profile.person_id).single(),
        supabase
          .from('person_contacts')
          .select('phone, email, hide_phone')
          .eq('person_id', profile.person_id)
          .maybeSingle(),
      ]);
      if (pErr) throw pErr;
      if (cErr) throw cErr;
      return { person, contact };
    },
  });

  const familyLabel = family ? `${family.name}${family.code ? ` (${family.code})` : ''}` : '';

  return (
    <PageTransition className="mx-auto max-w-2xl space-y-6">
      <SeoHead title={`${t('profile.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex items-center gap-2">
        <Icon icon={User} size={22} className="text-magenta" />
        <h1 className="text-2xl font-bold text-ink">{t('profile.title')}</h1>
      </div>

      {!profile?.person_id ? (
        <EmptyState title={t('profile.title')} description={t('directory.emptyDesc')} />
      ) : isLoading ? (
        <CardSkeleton />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : t('common.errorTitle')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : data?.person ? (
        <ProfileFormCard
          key={`${data.person.id}-${data.person.updated_at}`}
          person={data.person}
          contact={data.contact}
          userId={user?.id}
          familyLabel={familyLabel}
        />
      ) : null}
    </PageTransition>
  );
}
