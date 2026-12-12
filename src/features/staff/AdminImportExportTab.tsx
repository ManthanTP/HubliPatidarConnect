import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Download, FileSpreadsheet, FileText, GitMerge, Upload } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/Icon';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/authHooks';
import { getLocalizedName } from '@/lib/communityData';
import type { Json } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

interface ImportDryRunResult {
  dry_run: boolean;
  total: number;
  created: number;
  skipped: number;
  errors: Array<{ row: number; error: string }>;
  warnings: Array<{ row: number; full_name: string; warning: string }>;
}

export function AdminImportExportTab() {
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isAdmin = profile?.role === 'admin';
  const [importFilename, setImportFilename] = useState('');
  const [parsedRows, setParsedRows] = useState<Array<Record<string, unknown>>>([]);
  const [dryRunResult, setDryRunResult] = useState<ImportDryRunResult | null>(null);
  const [includeHiddenPhones, setIncludeHiddenPhones] = useState(false);
  const [groupFilter, setGroupFilter] = useState('');
  const [exporting, setExporting] = useState(false);
  const [backingUp, setBackingUp] = useState(false);

  const [sourcePersonId, setSourcePersonId] = useState('');
  const [targetPersonId, setTargetPersonId] = useState('');

  const { data: groups } = useQuery({
    queryKey: ['fixed-groups'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('groups')
        .select('id, name_en, name_gu, name_hi')
        .order('sort_order');
      if (error) throw error;
      return data;
    },
  });

  const { data: allPersons } = useQuery({
    queryKey: ['admin-merge-persons-picker'],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('persons')
        .select('id, full_name')
        .order('full_name')
        .limit(400);
      if (error) throw error;
      return data;
    },
  });

  const importMutation = useMutation({
    mutationFn: async (dryRun: boolean) => {
      const { data, error } = await supabase.rpc('admin_bulk_import_persons', {
        p_filename: importFilename || 'import.csv',
        p_rows: parsedRows as unknown as Json,
        p_dry_run: dryRun,
      });
      if (error) throw error;
      return data as unknown as ImportDryRunResult;
    },
    onSuccess: async (res) => {
      setDryRunResult(res);
      toast({
        title: res.dry_run
          ? `Dry run: ${String(res.created)} valid, ${String(res.skipped)} skipped`
          : `Imported ${String(res.created)} persons`,
        variant: 'success',
      });
      if (!res.dry_run) {
        await queryClient.invalidateQueries({ queryKey: ['members-directory'] });
      }
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const mergeMutation = useMutation({
    mutationFn: async () => {
      if (!sourcePersonId || !targetPersonId || sourcePersonId === targetPersonId) {
        throw new Error('Select two different person records');
      }
      const { error } = await supabase.rpc('admin_merge_persons', {
        p_source_person_id: sourcePersonId,
        p_target_person_id: targetPersonId,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setSourcePersonId('');
      setTargetPersonId('');
      toast({ title: t('common.save'), variant: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['members-directory'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-merge-persons-picker'] });
    },
    onError: (err: Error) => {
      toast({ title: t('common.errorTitle'), description: err.message, variant: 'error' });
    },
  });

  const loadExportRows = async () => {
    let pQuery = supabase
      .from('persons')
      .select('id, family_id, full_name, full_name_local, group_id, blood_group, area, occupation')
      .order('full_name')
      .limit(2000);
    if (groupFilter) {
      pQuery = pQuery.eq('group_id', groupFilter);
    }
    const [
      { data: persons, error: pErr },
      { data: families },
      { data: contacts },
      { data: firms },
    ] = await Promise.all([
      pQuery,
      supabase.from('families').select('id, name'),
      supabase.from('person_contacts').select('person_id, phone, hide_phone'),
      supabase.from('firms').select('person_id, firm_name'),
    ]);
    if (pErr) throw pErr;

    const famMap = new Map((families ?? []).map((f) => [f.id, f.name]));
    const grpMap = new Map((groups ?? []).map((g) => [g.id, getLocalizedName(g, i18n.language)]));
    const contactMap = new Map((contacts ?? []).map((c) => [c.person_id, c]));
    const firmMap = new Map<string, string[]>();
    for (const fm of firms ?? []) {
      const list = firmMap.get(fm.person_id) ?? [];
      list.push(fm.firm_name);
      firmMap.set(fm.person_id, list);
    }

    return persons.map((p) => {
      const c = contactMap.get(p.id);
      const allowHidden = isAdmin && includeHiddenPhones;
      const phone = c && (!c.hide_phone || allowHidden) ? c.phone : null;
      return {
        full_name: p.full_name,
        full_name_local: p.full_name_local,
        family_name: famMap.get(p.family_id) ?? '—',
        group_name: (p.group_id ? grpMap.get(p.group_id) : '') ?? '—',
        blood_group: p.blood_group,
        area: p.area,
        occupation: p.occupation,
        phone,
        firms: (firmMap.get(p.id) ?? []).join(', '),
      };
    });
  };

  const handleExport = async (kind: 'pdf' | 'excel') => {
    setExporting(true);
    try {
      const rows = await loadExportRows();
      const mod = await import('@/lib/directoryExport');
      if (kind === 'excel') {
        mod.exportDirectoryExcel(rows);
      } else {
        const blob = await mod.generateDirectoryPdf(rows);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `hpc-directory-${new Date().toISOString().slice(0, 10)}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      toast({
        title: t('common.errorTitle'),
        description: err instanceof Error ? err.message : 'Export failed',
        variant: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadBackup = async () => {
    setBackingUp(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Not signed in');
      const baseUrl = import.meta.env.VITE_SUPABASE_URL ?? '';
      const res = await fetch(`${baseUrl}/functions/v1/export-backup`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) {
        throw new Error(`Backup failed (${String(res.status)})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hpc-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: t('tools.downloadBackup'), variant: 'success' });
    } catch (err) {
      toast({
        title: t('common.errorTitle'),
        description: err instanceof Error ? err.message : 'Backup failed',
        variant: 'error',
      });
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* F32: Directory PDF Booklet & Excel Export */}
      <Card>
        <CardHeader>
          <CardTitle>Directory Export (PDF / Excel)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label htmlFor="export-group" className="block text-xs font-medium text-ink">
                {t('directory.allGroups')}
              </label>
              <select
                id="export-group"
                value={groupFilter}
                onChange={(e) => {
                  setGroupFilter(e.target.value);
                }}
                className="min-h-[40px] rounded-button border border-border bg-surface px-3 text-sm text-ink"
              >
                <option value="">{t('directory.allGroups')}</option>
                {(groups ?? []).map((g) => (
                  <option key={g.id} value={g.id}>
                    {getLocalizedName(g, i18n.language)}
                  </option>
                ))}
              </select>
            </div>

            {isAdmin ? (
              <label className="flex items-center gap-2 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={includeHiddenPhones}
                  onChange={(e) => {
                    setIncludeHiddenPhones(e.target.checked);
                  }}
                  className="h-4 w-4 accent-magenta"
                />
                <span>{t('tools.includeHiddenPhones')}</span>
              </label>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              loading={exporting}
              onClick={() => {
                void handleExport('pdf');
              }}
            >
              <Icon icon={FileText} size={15} />
              {t('tools.exportPdf')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={exporting}
              onClick={() => {
                void handleExport('excel');
              }}
            >
              <Icon icon={FileSpreadsheet} size={15} />
              {t('tools.exportExcel')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isAdmin ? (
        <>
          {/* F30: Bulk Import with Dry Run */}
          <Card>
            <CardHeader>
              <CardTitle>{t('tools.bulkImport')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void import('@/lib/directoryExport').then((mod) => {
                      mod.downloadBulkImportTemplate();
                    });
                  }}
                >
                  <Icon icon={Download} size={15} />
                  {t('tools.downloadTemplate')}
                </Button>

                <label
                  htmlFor="bulk-import-file"
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-button border border-dashed border-border bg-surface-alt px-3 py-1.5 text-xs font-semibold text-ink hover:border-magenta"
                >
                  <Icon icon={Upload} size={14} />
                  <span>{importFilename || 'Upload .xlsx / .csv'}</span>
                </label>
                <input
                  id="bulk-import-file"
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setImportFilename(f.name);
                    setDryRunResult(null);
                    void import('@/lib/directoryExport')
                      .then((mod) => mod.parseImportFile(f))
                      .then((rows) => {
                        setParsedRows(rows);
                      });
                  }}
                />
              </div>

              {parsedRows.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  <Badge variant="brand">{parsedRows.length} rows loaded</Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={importMutation.isPending}
                    onClick={() => {
                      importMutation.mutate(true);
                    }}
                  >
                    {t('tools.dryRun')}
                  </Button>
                  <Button
                    size="sm"
                    loading={importMutation.isPending}
                    onClick={() => {
                      importMutation.mutate(false);
                    }}
                  >
                    {t('tools.confirmImport')}
                  </Button>
                </div>
              ) : null}

              {dryRunResult ? (
                <div className="space-y-2 rounded-tile border border-border bg-surface-alt p-3 text-xs">
                  <p className="font-semibold text-ink">
                    Total: {dryRunResult.total} • Created/Valid: {dryRunResult.created} • Skipped:{' '}
                    {dryRunResult.skipped}
                  </p>
                  {dryRunResult.warnings.length > 0 ? (
                    <p className="text-magenta">
                      Duplicate warnings: {dryRunResult.warnings.map((w) => w.full_name).join(', ')}
                    </p>
                  ) : null}
                  {dryRunResult.errors.length > 0 ? (
                    <p className="text-error dark:text-magenta">
                      Errors:{' '}
                      {dryRunResult.errors
                        .map((e) => `Row ${String(e.row)}: ${e.error}`)
                        .join('; ')}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* F31: Merge Duplicate Persons */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Icon icon={GitMerge} size={18} className="text-magenta" />
                <CardTitle>{t('tools.mergePersons')}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <select
                aria-label={t('tools.sourcePerson')}
                value={sourcePersonId}
                onChange={(e) => {
                  setSourcePersonId(e.target.value);
                }}
                className="min-h-[40px] rounded-button border border-border bg-surface px-2 text-xs text-ink"
              >
                <option value="">{t('tools.sourcePerson')}</option>
                {(allPersons ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
              <select
                aria-label={t('tools.targetPerson')}
                value={targetPersonId}
                onChange={(e) => {
                  setTargetPersonId(e.target.value);
                }}
                className="min-h-[40px] rounded-button border border-border bg-surface px-2 text-xs text-ink"
              >
                <option value="">{t('tools.targetPerson')}</option>
                {(allPersons ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                loading={mergeMutation.isPending}
                onClick={() => {
                  mergeMutation.mutate();
                }}
              >
                {t('tools.mergeButton')}
              </Button>
            </CardContent>
          </Card>

          {/* F33: Backup Export ZIP */}
          <Card>
            <CardHeader>
              <CardTitle>{t('tools.downloadBackup')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                size="sm"
                loading={backingUp}
                onClick={() => {
                  void handleDownloadBackup();
                }}
              >
                <Icon icon={Archive} size={15} />
                {t('tools.downloadBackup')}
              </Button>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
