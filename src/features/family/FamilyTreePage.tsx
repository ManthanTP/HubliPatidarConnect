import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Cake, Check, Lock, Pencil, Plus, Send, TreePine, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SeoHead } from '@/components/SeoHead';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardSkeleton,
  CardTitle,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  PageTransition,
  Sheet,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { FamilyTreeCanvas } from '@/features/family/FamilyTreeCanvas';
import type { FamilyTreePerson } from '@/features/family/treeLayout';
import { BLOOD_GROUPS } from '@/lib/communityData';
import type { Database } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

type GenderType = Database['public']['Enums']['gender_type'];

interface PrivateInfo {
  dob: string | null;
  anniversary: string | null;
  address: string | null;
  notes: string | null;
}

interface ContactInfo {
  phone: string | null;
  email: string | null;
  hide_phone: boolean;
}

export function FamilyTreePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const targetFamilyId = id ?? profile?.family_id ?? '';
  const isOwnFamily = Boolean(profile?.family_id && targetFamilyId === profile.family_id);
  const isStaff = profile?.role === 'manager' || profile?.role === 'admin';
  const canSeePrivate = isOwnFamily || isStaff;
  const canEditFamily =
    Boolean(isOwnFamily && profile?.is_family_head) || profile?.role === 'admin';

  const [selectedPerson, setSelectedPerson] = useState<FamilyTreePerson | null>(null);

  // Add/Edit Person dialog state
  const [personDialogOpen, setPersonDialogOpen] = useState(false);
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [fullNameLocal, setFullNameLocal] = useState('');
  const [gender, setGender] = useState<GenderType>('male');
  const [fatherId, setFatherId] = useState('');
  const [motherId, setMotherId] = useState('');
  const [spouseId, setSpouseId] = useState('');
  const [area, setArea] = useState('');
  const [occupation, setOccupation] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [hidePhone, setHidePhone] = useState(false);
  const [dob, setDob] = useState('');
  const [anniversary, setAnniversary] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  // Edit Request dialog state (non-head member)
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [requestType, setRequestType] = useState<
    'add_person' | 'edit_person' | 'relation_change' | 'other'
  >('add_person');
  const [requestTargetId, setRequestTargetId] = useState('');
  const [requestNote, setRequestNote] = useState('');

  const { data: approvedFamilies } = useQuery({
    queryKey: ['approved-families-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('families')
        .select('id, name, code')
        .eq('status', 'approved')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  const {
    data: treeData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['family-tree', targetFamilyId, canSeePrivate],
    enabled: Boolean(targetFamilyId),
    queryFn: async () => {
      const { data: familyRow, error: famErr } = await supabase
        .from('families')
        .select('id, name, code, status')
        .eq('id', targetFamilyId)
        .maybeSingle();
      if (famErr) throw famErr;

      const { data: personRows, error: pErr } = await supabase
        .from('persons')
        .select(
          'id, family_id, full_name, full_name_local, gender, father_id, mother_id, spouse_id, photo_url, occupation, area, blood_group',
        )
        .eq('family_id', targetFamilyId)
        .order('created_at', { ascending: true });
      if (pErr) throw pErr;

      const personIds = personRows.map((p) => p.id);
      const firmsMap = new Map<string, string[]>();
      const contactsMap = new Map<string, ContactInfo>();
      const privateMap = new Map<string, PrivateInfo>();

      if (personIds.length > 0) {
        const { data: firmRows } = await supabase
          .from('firms')
          .select('person_id, firm_name')
          .in('person_id', personIds);
        for (const f of firmRows ?? []) {
          const list = firmsMap.get(f.person_id) ?? [];
          list.push(f.firm_name);
          firmsMap.set(f.person_id, list);
        }

        if (canSeePrivate) {
          const [{ data: contactRows }, { data: privateRows }] = await Promise.all([
            supabase
              .from('person_contacts')
              .select('person_id, phone, email, hide_phone')
              .in('person_id', personIds),
            supabase
              .from('person_private')
              .select('person_id, dob, anniversary, address, notes')
              .in('person_id', personIds),
          ]);
          for (const c of contactRows ?? []) {
            contactsMap.set(c.person_id, {
              phone: c.phone,
              email: c.email,
              hide_phone: c.hide_phone,
            });
          }
          for (const priv of privateRows ?? []) {
            privateMap.set(priv.person_id, {
              dob: priv.dob,
              anniversary: priv.anniversary,
              address: priv.address,
              notes: priv.notes,
            });
          }
        }
      }

      const nodes: FamilyTreePerson[] = personRows.map((p) => ({
        id: p.id,
        family_id: p.family_id,
        full_name: p.full_name,
        full_name_local: p.full_name_local,
        gender: p.gender,
        father_id: p.father_id,
        mother_id: p.mother_id,
        spouse_id: p.spouse_id,
        photo_url: p.photo_url,
        occupation: p.occupation,
        area: p.area,
        firms: firmsMap.get(p.id) ?? [],
      }));

      return {
        family: familyRow,
        nodes,
        rawPersons: personRows,
        contactsMap,
        privateMap,
      };
    },
  });

  const { data: editRequests } = useQuery({
    queryKey: ['family-edit-requests', targetFamilyId],
    enabled: Boolean(targetFamilyId && (isOwnFamily || profile?.role === 'admin')),
    queryFn: async () => {
      const { data, error: reqErr } = await supabase
        .from('family_edit_requests')
        .select('*')
        .eq('family_id', targetFamilyId)
        .order('created_at', { ascending: false })
        .limit(30);
      if (reqErr) throw reqErr;
      return data;
    },
  });

  const openAddDialog = () => {
    setEditingPersonId(null);
    setFullName('');
    setFullNameLocal('');
    setGender('male');
    setFatherId('');
    setMotherId('');
    setSpouseId('');
    setArea('');
    setOccupation('');
    setBloodGroup('');
    setPhone('');
    setEmail('');
    setHidePhone(false);
    setDob('');
    setAnniversary('');
    setAddress('');
    setNotes('');
    setPersonDialogOpen(true);
  };

  const openEditDialog = (person: FamilyTreePerson) => {
    const raw = treeData?.rawPersons.find((r) => r.id === person.id);
    const contact = treeData?.contactsMap.get(person.id);
    const priv = treeData?.privateMap.get(person.id);
    setEditingPersonId(person.id);
    setFullName(person.full_name);
    setFullNameLocal(person.full_name_local ?? '');
    setGender(person.gender ?? 'male');
    setFatherId(person.father_id ?? '');
    setMotherId(person.mother_id ?? '');
    setSpouseId(person.spouse_id ?? '');
    setArea(person.area ?? '');
    setOccupation(person.occupation ?? '');
    setBloodGroup(raw?.blood_group ?? '');
    setPhone(contact?.phone ?? '');
    setEmail(contact?.email ?? '');
    setHidePhone(contact?.hide_phone ?? false);
    setDob(priv?.dob ?? '');
    setAnniversary(priv?.anniversary ?? '');
    setAddress(priv?.address ?? '');
    setNotes(priv?.notes ?? '');
    setPersonDialogOpen(true);
  };

  const savePersonMutation = useMutation({
    mutationFn: async () => {
      if (!targetFamilyId) throw new Error('Missing family id');
      if (fullName.trim().length < 2) throw new Error(t('auth.invalidFullName'));

      if (editingPersonId) {
        const [{ error: pErr }, { error: cErr }, { error: privErr }] = await Promise.all([
          supabase
            .from('persons')
            .update({
              full_name: fullName.trim(),
              full_name_local: fullNameLocal.trim() || null,
              gender,
              father_id: fatherId || null,
              mother_id: motherId || null,
              spouse_id: spouseId || null,
              area: area.trim() || null,
              occupation: occupation.trim() || null,
              blood_group: bloodGroup || null,
            })
            .eq('id', editingPersonId),
          supabase
            .from('person_contacts')
            .update({
              phone: phone.trim() || null,
              email: email.trim() || null,
              hide_phone: hidePhone,
            })
            .eq('person_id', editingPersonId),
          supabase
            .from('person_private')
            .update({
              dob: dob || null,
              anniversary: anniversary || null,
              address: address.trim() || null,
              notes: notes.trim() || null,
            })
            .eq('person_id', editingPersonId),
        ]);
        if (pErr) throw pErr;
        if (cErr) throw cErr;
        if (privErr) throw privErr;
      } else {
        const { error: rpcErr } = await supabase.rpc('add_family_person', {
          p_family_id: targetFamilyId,
          p_full_name: fullName.trim(),
          p_full_name_local: fullNameLocal.trim() || undefined,
          p_gender: gender,
          p_father_id: fatherId || undefined,
          p_mother_id: motherId || undefined,
          p_spouse_id: spouseId || undefined,
          p_area: area.trim() || undefined,
          p_occupation: occupation.trim() || undefined,
          p_blood_group: bloodGroup || undefined,
          p_phone: phone.trim() || undefined,
          p_email: email.trim() || undefined,
          p_hide_phone: hidePhone,
          p_dob: dob || undefined,
          p_anniversary: anniversary || undefined,
          p_address: address.trim() || undefined,
          p_notes: notes.trim() || undefined,
        });
        if (rpcErr) throw rpcErr;
      }
    },
    onSuccess: async () => {
      setPersonDialogOpen(false);
      setSelectedPerson(null);
      toast({ title: t('familyTree.personSaved'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['family-tree', targetFamilyId] });
      await queryClient.invalidateQueries({ queryKey: ['members-directory'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const submitRequestMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !profile?.family_id) throw new Error('Not signed in');
      if (!requestNote.trim()) throw new Error('Please describe the requested edit');
      const { error: insErr } = await supabase.from('family_edit_requests').insert({
        family_id: profile.family_id,
        requested_by: user.id,
        target_person_id: requestTargetId || null,
        request_type: requestType,
        note: requestNote.trim(),
      });
      if (insErr) throw insErr;
    },
    onSuccess: async () => {
      setRequestDialogOpen(false);
      setRequestNote('');
      setRequestTargetId('');
      toast({ title: t('familyTree.requestSubmitted'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['family-edit-requests', targetFamilyId] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const reviewRequestMutation = useMutation({
    mutationFn: async ({ reqId, approve }: { reqId: string; approve: boolean }) => {
      const { error: rpcErr } = await supabase.rpc('review_family_edit_request', {
        p_request_id: reqId,
        p_approve: approve,
      });
      if (rpcErr) throw rpcErr;
    },
    onSuccess: async () => {
      toast({ title: t('familyTree.requestReviewed'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['family-edit-requests', targetFamilyId] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const selectedContact = selectedPerson ? treeData?.contactsMap.get(selectedPerson.id) : undefined;
  const selectedPrivate = selectedPerson ? treeData?.privateMap.get(selectedPerson.id) : undefined;
  const personNameMap = new Map((treeData?.nodes ?? []).map((n) => [n.id, n.full_name]));

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      <SeoHead title={`${t('familyTree.title')} | Hubli Patidar Connect`} noindex />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon icon={TreePine} size={22} className="text-magenta" />
          <h1 className="text-2xl font-bold text-ink">
            {treeData?.family?.name
              ? `${treeData.family.name} — ${t('familyTree.title')}`
              : t('familyTree.title')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/app/celebrations">
              <Icon icon={Cake} size={15} className="text-magenta" />
              {t('familyTree.celebrationsTitle')}
            </Link>
          </Button>
          {canEditFamily ? (
            <Button size="sm" onClick={openAddDialog}>
              <Icon icon={Plus} size={15} />
              {t('familyTree.addPerson')}
            </Button>
          ) : isOwnFamily ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setRequestDialogOpen(true);
              }}
            >
              <Icon icon={Send} size={15} />
              {t('familyTree.requestEdit')}
            </Button>
          ) : null}
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-4 p-4">
          <div className="w-full max-w-xs space-y-1.5">
            <label htmlFor="family-switcher" className="block text-sm font-medium text-ink">
              {t('familyTree.switchFamily')}
            </label>
            <select
              id="family-switcher"
              value={targetFamilyId}
              onChange={(e) => {
                const nextId = e.target.value;
                if (nextId === profile?.family_id) {
                  navigate('/app/family');
                } else if (nextId) {
                  navigate(`/app/family/${nextId}`);
                }
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              {(approvedFamilies ?? []).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                  {f.id === profile?.family_id ? ` (${t('familyTree.yourFamily')})` : ''}
                </option>
              ))}
            </select>
          </div>

          {!canSeePrivate && targetFamilyId ? (
            <div className="flex items-center gap-2 rounded-button border border-border bg-surface-alt px-3 py-2 text-xs font-medium text-muted">
              <Icon icon={Lock} size={14} className="text-magenta" />
              <span>{t('familyTree.publicViewNotice')}</span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {isLoading ? (
        <CardSkeleton />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : t('common.errorTitle')}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : !treeData || treeData.nodes.length === 0 ? (
        <EmptyState title={t('directory.emptyTitle')} description={t('directory.emptyDesc')} />
      ) : (
        <FamilyTreeCanvas
          persons={treeData.nodes}
          selectedPersonId={selectedPerson?.id ?? null}
          onSelectPerson={setSelectedPerson}
        />
      )}

      {(isOwnFamily || profile?.role === 'admin') && editRequests && editRequests.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('familyTree.requestsTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {editRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-button border border-border bg-surface-alt p-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">{req.request_type}</Badge>
                    <Badge
                      variant={
                        req.status === 'approved'
                          ? 'success'
                          : req.status === 'rejected'
                            ? 'error'
                            : 'warning'
                      }
                    >
                      {req.status}
                    </Badge>
                    {req.target_person_id && personNameMap.get(req.target_person_id) ? (
                      <span className="text-xs font-semibold text-ink">
                        {personNameMap.get(req.target_person_id)}
                      </span>
                    ) : null}
                  </div>
                  {req.note ? <p className="text-sm text-ink">{req.note}</p> : null}
                </div>
                {canEditFamily && req.status === 'pending' ? (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        reviewRequestMutation.mutate({ reqId: req.id, approve: true });
                      }}
                    >
                      <Icon icon={Check} size={14} />
                      {t('admin.approve')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        reviewRequestMutation.mutate({ reqId: req.id, approve: false });
                      }}
                    >
                      <Icon icon={X} size={14} />
                      {t('admin.reject')}
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Selected Node Detail Sheet */}
      <Sheet
        open={Boolean(selectedPerson)}
        onOpenChange={(open) => {
          if (!open) setSelectedPerson(null);
        }}
        title={selectedPerson?.full_name ?? ''}
      >
        {selectedPerson ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar src={selectedPerson.photo_url} name={selectedPerson.full_name} size="md" />
              <div>
                <p className="font-bold text-ink">{selectedPerson.full_name}</p>
                {selectedPerson.full_name_local ? (
                  <p className="text-xs text-muted">{selectedPerson.full_name_local}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5 text-sm">
              {selectedPerson.father_id ? (
                <p>
                  <span className="text-muted">{t('familyTree.father')}: </span>
                  <span className="font-medium text-ink">
                    {personNameMap.get(selectedPerson.father_id) ?? '—'}
                  </span>
                </p>
              ) : null}
              {selectedPerson.mother_id ? (
                <p>
                  <span className="text-muted">{t('familyTree.mother')}: </span>
                  <span className="font-medium text-ink">
                    {personNameMap.get(selectedPerson.mother_id) ?? '—'}
                  </span>
                </p>
              ) : null}
              {selectedPerson.spouse_id ? (
                <p>
                  <span className="text-muted">{t('familyTree.spouse')}: </span>
                  <span className="font-medium text-ink">
                    {personNameMap.get(selectedPerson.spouse_id) ?? '—'}
                  </span>
                </p>
              ) : null}
              {selectedPerson.firms.length > 0 ? (
                <p>
                  <span className="text-muted">{t('directory.firms')}: </span>
                  <span className="font-medium text-brand dark:text-magenta">
                    {selectedPerson.firms.join(', ')}
                  </span>
                </p>
              ) : null}
            </div>

            {canSeePrivate ? (
              <div className="space-y-1.5 rounded-tile border border-border bg-surface-alt p-3 text-xs">
                {selectedContact?.phone ? (
                  <p>
                    <span className="text-muted">{t('auth.phoneLabel')}: </span>
                    <span className="font-semibold text-ink">{selectedContact.phone}</span>
                  </p>
                ) : null}
                {selectedPrivate?.dob ? (
                  <p>
                    <span className="text-muted">{t('familyTree.dob')}: </span>
                    <span className="text-ink">{selectedPrivate.dob}</span>
                  </p>
                ) : null}
                {selectedPrivate?.anniversary ? (
                  <p>
                    <span className="text-muted">{t('familyTree.anniversary')}: </span>
                    <span className="text-ink">{selectedPrivate.anniversary}</span>
                  </p>
                ) : null}
                {selectedPrivate?.address ? (
                  <p>
                    <span className="text-muted">{t('familyTree.privateAddress')}: </span>
                    <span className="text-ink">{selectedPrivate.address}</span>
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <Icon icon={Lock} size={13} />
                {t('familyTree.publicViewNotice')}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <Link to={`/app/members/${selectedPerson.id}`}>{t('nav.members')}</Link>
              </Button>
              {canEditFamily ? (
                <Button
                  size="sm"
                  onClick={() => {
                    openEditDialog(selectedPerson);
                  }}
                >
                  <Icon icon={Pencil} size={14} />
                  {t('familyTree.editPerson')}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Sheet>

      {/* Add / Edit Person Dialog (Family Head / Admin) */}
      <Dialog
        open={personDialogOpen}
        onOpenChange={setPersonDialogOpen}
        title={editingPersonId ? t('familyTree.editPerson') : t('familyTree.addPerson')}
        className="max-h-[90vh] max-w-lg overflow-y-auto"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            savePersonMutation.mutate();
          }}
          className="space-y-3"
        >
          <Input
            label={t('auth.fullNameLabel')}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
            }}
            required
          />
          <Input
            label={t('auth.fullNameLocalLabel')}
            value={fullNameLocal}
            onChange={(e) => {
              setFullNameLocal(e.target.value);
            }}
          />

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="ft-gender" className="block text-sm font-medium text-ink">
                {t('auth.genderLabel')}
              </label>
              <select
                id="ft-gender"
                value={gender}
                onChange={(e) => {
                  setGender(e.target.value as GenderType);
                }}
                className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
              >
                <option value="male">{t('auth.genderMale')}</option>
                <option value="female">{t('auth.genderFemale')}</option>
                <option value="other">{t('auth.genderOther')}</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="ft-blood" className="block text-sm font-medium text-ink">
                {t('directory.bloodGroup')}
              </label>
              <select
                id="ft-blood"
                value={bloodGroup}
                onChange={(e) => {
                  setBloodGroup(e.target.value);
                }}
                className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
              >
                <option value="">{t('familyTree.none')}</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="ft-father" className="block text-xs font-medium text-ink">
                {t('familyTree.father')}
              </label>
              <select
                id="ft-father"
                value={fatherId}
                onChange={(e) => {
                  setFatherId(e.target.value);
                }}
                className="min-h-[40px] w-full rounded-button border border-border bg-surface px-2 text-xs text-ink dark:border-muted/60"
              >
                <option value="">{t('familyTree.none')}</option>
                {(treeData?.nodes ?? [])
                  .filter((n) => n.id !== editingPersonId)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.full_name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="ft-mother" className="block text-xs font-medium text-ink">
                {t('familyTree.mother')}
              </label>
              <select
                id="ft-mother"
                value={motherId}
                onChange={(e) => {
                  setMotherId(e.target.value);
                }}
                className="min-h-[40px] w-full rounded-button border border-border bg-surface px-2 text-xs text-ink dark:border-muted/60"
              >
                <option value="">{t('familyTree.none')}</option>
                {(treeData?.nodes ?? [])
                  .filter((n) => n.id !== editingPersonId)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.full_name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="ft-spouse" className="block text-xs font-medium text-ink">
                {t('familyTree.spouse')}
              </label>
              <select
                id="ft-spouse"
                value={spouseId}
                onChange={(e) => {
                  setSpouseId(e.target.value);
                }}
                className="min-h-[40px] w-full rounded-button border border-border bg-surface px-2 text-xs text-ink dark:border-muted/60"
              >
                <option value="">{t('familyTree.none')}</option>
                {(treeData?.nodes ?? [])
                  .filter((n) => n.id !== editingPersonId)
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.full_name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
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
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              label={t('auth.phoneLabel')}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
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
          </div>

          <label className="flex items-center gap-2 text-xs text-ink">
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

          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              type="date"
              label={t('familyTree.dob')}
              value={dob}
              onChange={(e) => {
                setDob(e.target.value);
              }}
            />
            <Input
              type="date"
              label={t('familyTree.anniversary')}
              value={anniversary}
              onChange={(e) => {
                setAnniversary(e.target.value);
              }}
            />
          </div>

          <Input
            label={t('familyTree.privateAddress')}
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
            }}
          />
          <Input
            label={t('familyTree.privateNotes')}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
            }}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPersonDialogOpen(false);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={savePersonMutation.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Member Edit Request Dialog */}
      <Dialog
        open={requestDialogOpen}
        onOpenChange={setRequestDialogOpen}
        title={t('familyTree.requestEdit')}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitRequestMutation.mutate();
          }}
          className="space-y-3"
        >
          <div className="space-y-1">
            <label htmlFor="req-type" className="block text-sm font-medium text-ink">
              {t('familyTree.requestType')}
            </label>
            <select
              id="req-type"
              value={requestType}
              onChange={(e) => {
                setRequestType(
                  e.target.value as 'add_person' | 'edit_person' | 'relation_change' | 'other',
                );
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              <option value="add_person">{t('familyTree.addPerson')}</option>
              <option value="edit_person">{t('familyTree.editPerson')}</option>
              <option value="relation_change">Relation Update</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="req-person" className="block text-sm font-medium text-ink">
              {t('familyTree.targetPerson')}
            </label>
            <select
              id="req-person"
              value={requestTargetId}
              onChange={(e) => {
                setRequestTargetId(e.target.value);
              }}
              className="min-h-[44px] w-full rounded-button border border-border bg-surface px-3 text-sm text-ink dark:border-muted/60"
            >
              <option value="">{t('familyTree.none')}</option>
              {(treeData?.nodes ?? []).map((n) => (
                <option key={n.id} value={n.id}>
                  {n.full_name}
                </option>
              ))}
            </select>
          </div>

          <Input
            label={t('familyTree.requestDetails')}
            value={requestNote}
            onChange={(e) => {
              setRequestNote(e.target.value);
            }}
            required
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRequestDialogOpen(false);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={submitRequestMutation.isPending}>
              {t('familyTree.requestEdit')}
            </Button>
          </div>
        </form>
      </Dialog>
    </PageTransition>
  );
}
