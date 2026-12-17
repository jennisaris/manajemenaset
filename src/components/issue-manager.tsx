'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  deleteIssue,
  deleteIssueProgress,
  getIssueProgress,
  persistIssue,
  persistIssueProgress,
} from '@/lib/issue-crud';
import { isSupabaseConfigured } from '@/lib/supabase';
import { createAssetDocumentPreviewUrl, uploadIssueProgressDocument } from '@/lib/storage';
import type { Asset, AssetIssue, IssueProgress, ProgressDocumentItem } from '@/lib/types';
import { formatDateForInput } from '@/lib/date-utils';
import { getIssueStageInfo } from '@/lib/issue-stages';
import { formatKodeSatker, getCanonicalSatkerName } from '@/lib/satker-utils';

import { IssueFilterBar } from '@/components/issues/issue-filter-bar';
import { IssueCardItem } from '@/components/issues/issue-card-item';
import { IssueFormModal } from '@/components/issues/issue-form-modal';
import { IssueProgressModal } from '@/components/issues/issue-progress-modal';

export { formatKodeSatker, getCanonicalSatkerName };

type IssueManagerProps = {
  assets: Asset[];
  issues: AssetIssue[];
  canManage: boolean;
  onIssuesChange: (issues: AssetIssue[]) => void;
};

function emptyIssue(nextId: number): AssetIssue {
  return {
    id: nextId,
    asset_id: null,
    issue_title: '',
    issue_type: 'Administrasi',
    priority: 'Sedang',
    status: 'tahap_siman',
    found_date: new Date().toISOString().slice(0, 10),
    description: '',
    source_kode_satker: null,
    source_satker: null,
    jenis_satker: null,
    jenis_barang: null,
    nama_barang: null,
    nup: null,
    qty_luas: null,
    satuan: null,
    lokasi: null,
    dokumen_kepemilikan: null,
    tindak_lanjut_sebelumnya: null,
    tindak_lanjut_kemdiktisaintek: null,
    rencana_tindak_lanjut: null,
    timeline: null,
    kategori_kasus: null,
    jenis_pengelolaan: null,
    kategori_1: null,
    kategori_2: null,
    unit_penanggung_jawab: null,
    pic_satker: null,
    periode: null,
    pic_biro_bmn: null,
    aktivitas_rapat: null,
    bobot_penyelesaian: 5,
    progres_penyelesaian: 5,
    indikator_penyelesaian: null,
  };
}

export function IssueManager({ assets, issues, canManage, onIssuesChange }: IssueManagerProps) {
  const [items, setItems] = useState(issues);

  useEffect(() => {
    setItems(issues);
  }, [issues]);

  const [draft, setDraft] = useState<AssetIssue | null>(null);
  const [progressDraft, setProgressDraft] = useState<IssueProgress | null>(null);
  const [progressItems, setProgressItems] = useState<IssueProgress[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [message, setMessage] = useState(
    isSupabaseConfigured
      ? 'Mode database aktif: permasalahan akan disimpan ke PostgreSQL lokal.'
      : 'Mode demo: permasalahan tersimpan lokal sampai env PostgreSQL lokal diisi.'
  );
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [progressFiles, setProgressFiles] = useState<File[]>([]);
  const [existingDocuments, setExistingDocuments] = useState<ProgressDocumentItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [expandedProgressIds, setExpandedProgressIds] = useState<Set<number>>(new Set());
  const [expandedSourceIds, setExpandedSourceIds] = useState<Set<number>>(new Set());

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSatker, setFilterSatker] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const assetOptions = useMemo(
    () =>
      assets.map((asset) => {
        const code6 = formatKodeSatker(asset.kode_satker);
        const codeSuffix = code6 ? ` [Satker: ${code6}]` : '';
        return { id: asset.id, label: `${asset.asset_code} — ${asset.asset_name}${codeSuffix}` };
      }),
    [assets]
  );
  const assetById = useMemo(() => new Map(assets.map((asset) => [asset.id, asset])), [assets]);

  const uniqueSatkersWithCode = useMemo(() => {
    const map = new Map<string, { key: string; name: string; code: string | null }>();
    items.forEach((item) => {
      const asset = item.asset_id != null ? assetById.get(item.asset_id) : undefined;
      const rawName =
        asset?.campus_name || asset?.nama_satker || item.source_satker || item.issue_title.match(/^\[(.*?)\]/)?.[1];
      const canonical = getCanonicalSatkerName(rawName);
      const code = formatKodeSatker(asset?.kode_satker || item.source_kode_satker);
      const key = code || canonical;

      if (!map.has(key)) {
        map.set(key, { key, name: canonical, code });
      } else if (!map.get(key)?.code && code) {
        map.set(key, { key, name: canonical, code });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [items, assetById]);

  const filteredIssues = useMemo(() => {
    return items.filter((item) => {
      const asset = item.asset_id != null ? assetById.get(item.asset_id) : undefined;
      const rawSatker =
        asset?.campus_name || asset?.nama_satker || item.source_satker || item.issue_title.match(/^\[(.*?)\]/)?.[1];
      const satkerName = (rawSatker || '').toLowerCase();
      const codeFull = (asset?.kode_satker || item.source_kode_satker || '').toLowerCase();
      const code6 = formatKodeSatker(asset?.kode_satker || item.source_kode_satker);
      const canonical = getCanonicalSatkerName(rawSatker);
      const title = item.issue_title.toLowerCase();
      const desc = (item.description || '').toLowerCase();
      const q = searchQuery.toLowerCase().trim();

      if (q) {
        const matchQuery =
          title.includes(q) ||
          desc.includes(q) ||
          satkerName.includes(q) ||
          codeFull.includes(q) ||
          (code6 && code6.toLowerCase().includes(q)) ||
          canonical.toLowerCase().includes(q);
        if (!matchQuery) return false;
      }

      if (filterSatker) {
        const matchSatker =
          (code6 && code6 === filterSatker) ||
          canonical === filterSatker ||
          satkerName.includes(filterSatker.toLowerCase()) ||
          title.includes(`[${filterSatker.toLowerCase()}]`);
        if (!matchSatker) return false;
      }

      if (filterStatus) {
        const itemStage = getIssueStageInfo(item.status);
        if (item.status !== filterStatus && itemStage.key !== filterStatus) return false;
      }

      if (filterPriority) {
        if ((item.priority || '').toLowerCase() !== filterPriority.toLowerCase()) return false;
      }

      return true;
    });
  }, [items, assetById, searchQuery, filterSatker, filterStatus, filterPriority]);

  const totalPages = Math.max(1, Math.ceil(filteredIssues.length / itemsPerPage));
  const effectiveCurrentPage = Math.min(currentPage, totalPages);
  const visibleIssues = useMemo(
    () =>
      filteredIssues.slice(
        (effectiveCurrentPage - 1) * itemsPerPage,
        effectiveCurrentPage * itemsPerPage
      ),
    [effectiveCurrentPage, filteredIssues, itemsPerPage]
  );

  useEffect(() => {
    getIssueProgress().then(setProgressItems).catch(() => setProgressItems([]));
  }, []);

  function toggleProgress(issueId: number) {
    setExpandedProgressIds((current) => {
      const next = new Set(current);
      if (next.has(issueId)) next.delete(issueId);
      else next.add(issueId);
      return next;
    });
  }

  function toggleSourceDetail(issueId: number) {
    setExpandedSourceIds((current) => {
      const next = new Set(current);
      if (next.has(issueId)) next.delete(issueId);
      else next.add(issueId);
      return next;
    });
  }

  function openCreate() {
    if (!canManage) return;
    setDraft(emptyIssue(Math.max(0, ...items.map((item) => item.id)) + 1));
    setFormOpen(true);
    setProgressOpen(false);
    setMessage(
      isSupabaseConfigured
        ? 'Permasalahan baru akan ditulis ke asset_issues.'
        : 'Mode demo: permasalahan baru tersimpan lokal.'
    );
  }

  function openIssueMap(issue: AssetIssue) {
    if (issue.asset_id == null) return;
    window.open(`/map?assetId=${issue.asset_id}&issueId=${issue.id}`, '_blank', 'noopener,noreferrer');
  }

  function openEdit(item: AssetIssue) {
    if (!canManage) return;
    const linked = item.asset_id != null ? assetById.get(item.asset_id) : undefined;
    setDraft({
      ...item,
      source_kode_satker: item.source_kode_satker ?? linked?.kode_satker ?? null,
      source_satker: item.source_satker ?? linked?.nama_satker ?? linked?.campus_name ?? null,
      description: item.description ?? '',
      found_date: formatDateForInput(item.found_date),
    });
    setFormOpen(true);
    setProgressOpen(false);
    setMessage(
      isSupabaseConfigured
        ? 'Perubahan permasalahan akan ditulis ke asset_issues.'
        : 'Mode demo: perubahan tersimpan lokal.'
    );
  }

  function updateDraft(patch: Partial<AssetIssue>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  }

  function closeForm() {
    setDraft(null);
    setFormOpen(false);
    setIsSaving(false);
  }

  function openProgress(issue: AssetIssue) {
    if (!canManage) return;
    setProgressDraft({
      id: 0,
      issue_id: issue.id,
      progress_date: new Date().toISOString().slice(0, 10),
      progress_description: '',
      responsible_person: '',
      result_note: '',
      status: getIssueStageInfo(issue.status).key,
    });
    setProgressFiles([]);
    setExistingDocuments([]);
    setProgressOpen(true);
    setFormOpen(false);
    setMessage(
      isSupabaseConfigured
        ? 'Tindak lanjut baru akan disimpan ke issue_progress.'
        : 'Mode demo: tindak lanjut tersimpan lokal.'
    );
  }

  function openEditProgress(progress: IssueProgress) {
    if (!canManage) return;
    setProgressDraft({
      ...progress,
      progress_date: formatDateForInput(progress.progress_date),
    });
    setProgressFiles([]);
    const docs =
      progress.documents && progress.documents.length > 0
        ? progress.documents
        : progress.document_path || progress.document_name || progress.document_url
        ? [
            {
              name: progress.document_name || 'Dokumen Progress',
              path: progress.document_path,
              url:
                progress.document_url ||
                (progress.document_path ? `/uploads/${progress.document_path}` : null),
            },
          ]
        : [];
    setExistingDocuments(docs);
    setProgressOpen(true);
    setFormOpen(false);
    setMessage(
      isSupabaseConfigured
        ? 'Perubahan tindak lanjut akan disimpan ke issue_progress.'
        : 'Mode demo: perubahan tersimpan lokal.'
    );
  }

  function updateProgressDraft(patch: Partial<IssueProgress>) {
    setProgressDraft((current) => (current ? { ...current, ...patch } : current));
  }

  function closeProgressForm() {
    setProgressDraft(null);
    setProgressOpen(false);
    setIsSaving(false);
    setProgressFiles([]);
    setExistingDocuments([]);
  }

  function handleAddProgressDocuments(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const maxSizeBytes = 10 * 1024 * 1024;
    const validFiles: File[] = [];
    const oversizedFiles: string[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (file.size > maxSizeBytes) {
        oversizedFiles.push(file.name);
      } else {
        validFiles.push(file);
      }
    }

    if (oversizedFiles.length > 0) {
      setMessage(`File melebihi batas 10MB: ${oversizedFiles.join(', ')}`);
    }

    if (validFiles.length > 0) {
      setProgressFiles((prev) => [...prev, ...validFiles]);
      setMessage(
        isSupabaseConfigured
          ? `${validFiles.length} berkas baru ditambahkan.`
          : `${validFiles.length} berkas baru ditambahkan (preview lokal).`
      );
    }
  }

  function handleRemoveNewProgressFile(index: number) {
    setProgressFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function handleRemoveExistingDocument(index: number) {
    setExistingDocuments((prev) => prev.filter((_, i) => i !== index));
  }

  async function openSingleDocumentUrl(url?: string | null, path?: string | null) {
    try {
      const finalUrl = url || (path ? await createAssetDocumentPreviewUrl(path) : null);
      if (!finalUrl) {
        setMessage('Dokumen progress belum tersedia.');
        return;
      }
      window.open(finalUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal membuka dokumen progress.');
    }
  }

  async function deleteSelectedIssue(item: AssetIssue) {
    if (!canManage || deletingId !== null) return;
    const confirmed = window.confirm(`Hapus data permasalahan "${item.issue_title}"?`);
    if (!confirmed) return;

    setDeletingId(item.id);
    setMessage(
      isSupabaseConfigured
        ? 'Menghapus permasalahan dari PostgreSQL lokal...'
        : 'Menghapus permasalahan dari state lokal demo...'
    );

    try {
      const result = await deleteIssue(item.id);
      const nextItems = items.filter((current) => current.id !== item.id);
      setItems(nextItems);
      onIssuesChange(nextItems);
      if (draft?.id === item.id) closeForm();
      setMessage(
        result.mode === 'postgres'
          ? 'Permasalahan berhasil dihapus dari PostgreSQL lokal.'
          : 'Permasalahan berhasil dihapus di mode demo.'
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal menghapus permasalahan.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleDeleteProgress(progress: IssueProgress) {
    if (!canManage) return;
    if (!confirm('Hapus catatan tindak lanjut ini?')) return;
    try {
      await deleteIssueProgress(progress.id);
      setProgressItems((prev) => prev.filter((p) => p.id !== progress.id));
      setMessage('Tindak lanjut berhasil dihapus.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal menghapus tindak lanjut.');
    }
  }

  async function saveIssue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;

    if (!draft.issue_title.trim()) {
      setMessage('Judul permasalahan wajib diisi.');
      return;
    }

    setIsSaving(true);
    setMessage(
      isSupabaseConfigured
        ? 'Menyimpan permasalahan ke PostgreSQL lokal...'
        : 'Menyimpan permasalahan ke state lokal demo...'
    );

    try {
      const isNew = !items.some((item) => Number(item.id) === Number(draft.id));
      const result = await persistIssue(
        {
          ...draft,
          issue_title: draft.issue_title.trim(),
          description: draft.description?.trim() || null,
          found_date: formatDateForInput(draft.found_date) || null,
        },
        { isNew }
      );
      const saved = result.issue;
      const nextItems = items.some((item) => Number(item.id) === Number(saved.id))
        ? items.map((item) => (Number(item.id) === Number(saved.id) ? saved : item))
        : [saved, ...items];
      setItems(nextItems);
      onIssuesChange(nextItems);
      setMessage(
        result.mode === 'postgres'
          ? 'Permasalahan berhasil disimpan ke PostgreSQL lokal.'
          : 'Permasalahan berhasil disimpan di mode demo.'
      );
      closeForm();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal menyimpan permasalahan.');
      setIsSaving(false);
    }
  }

  async function saveProgress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!progressDraft) return;

    if (!progressDraft.progress_description.trim()) {
      setMessage('Informasi terbaru / temuan wajib diisi.');
      return;
    }

    setIsSaving(true);
    setMessage(
      isSupabaseConfigured
        ? 'Menyimpan progress ke PostgreSQL lokal...'
        : 'Menyimpan progress ke state lokal demo...'
    );

    try {
      const finalDocuments: ProgressDocumentItem[] = [...existingDocuments];

      if (progressFiles.length > 0) {
        for (const file of progressFiles) {
          if (isSupabaseConfigured) {
            const uploaded = await uploadIssueProgressDocument({
              issueId: progressDraft.issue_id,
              file,
            });
            finalDocuments.push({
              name: file.name,
              path: uploaded.path,
              url: `/uploads/${uploaded.path}`,
            });
          } else {
            finalDocuments.push({
              name: file.name,
              url: URL.createObjectURL(file),
            });
          }
        }
      }

      const saved: IssueProgress = {
        ...progressDraft,
        document_name: finalDocuments[0]?.name ?? null,
        document_path: finalDocuments[0]?.path ?? null,
        document_url: finalDocuments[0]?.url ?? null,
        documents: finalDocuments,
      };

      const result = await persistIssueProgress({
        ...saved,
        progress_description: saved.progress_description.trim(),
        responsible_person: saved.responsible_person?.trim() || null,
        result_note: saved.result_note?.trim() || null,
      });

      const nextProgressItems = [
        result.progress,
        ...progressItems.filter((item) => item.id !== result.progress.id),
      ];
      nextProgressItems.sort(
        (a, b) =>
          new Date(b.progress_date).getTime() - new Date(a.progress_date).getTime() ||
          b.id - a.id
      );
      setProgressItems(nextProgressItems);

      const targetIssue = items.find((item) => item.id === progressDraft.issue_id);
      const nextStageKey = getIssueStageInfo(progressDraft.status).key;
      if (
        targetIssue &&
        getIssueStageInfo(targetIssue.status).key !== nextStageKey
      ) {
        const updatedIssue = { ...targetIssue, status: nextStageKey };
        const updatedResult = await persistIssue(updatedIssue, { isNew: false });
        const nextItems = items.map((item) =>
          item.id === updatedIssue.id ? updatedResult.issue : item
        );
        setItems(nextItems);
        onIssuesChange(nextItems);
      }

      setExpandedProgressIds((current) => new Set(current).add(progressDraft.issue_id));
      setMessage(
        result.mode === 'postgres'
          ? progressDraft.id > 0
            ? 'Perubahan tindak lanjut berhasil disimpan.'
            : 'Tindak lanjut permasalahan berhasil disimpan ke PostgreSQL lokal.'
          : 'Tindak lanjut berhasil disimpan di mode demo.'
      );
      closeProgressForm();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Gagal menyimpan progress permasalahan.'
      );
      setIsSaving(false);
    }
  }

  if (formOpen && draft) {
    const isEditMode = items.some((item) => item.id === draft.id);
    return (
      <IssueFormModal
        assets={assets}
        draft={draft}
        onUpdateDraft={updateDraft}
        onSave={saveIssue}
        onClose={closeForm}
        isSaving={isSaving}
        isEditMode={isEditMode}
      />
    );
  }

  if (progressOpen && progressDraft) {
    return (
      <IssueProgressModal
        progressDraft={progressDraft}
        onUpdateDraft={updateProgressDraft}
        onSave={saveProgress}
        onClose={closeProgressForm}
        isSaving={isSaving}
        progressFiles={progressFiles}
        existingDocuments={existingDocuments}
        onAddDocuments={handleAddProgressDocuments}
        onRemoveNewFile={handleRemoveNewProgressFile}
        onRemoveExistingDocument={handleRemoveExistingDocument}
        onOpenDocumentUrl={openSingleDocumentUrl}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-card border border-border bg-white p-6 shadow-sm" id="issues">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-bold text-foreground">Daftar Permasalahan Aset</h3>
          <p
            className={`mt-1 text-xs font-medium ${
              message.includes('Gagal') || message.includes('wajib')
                ? 'text-error'
                : 'text-secondary'
            }`}
          >
            {message}
          </p>
        </div>
        <button
          onClick={openCreate}
          disabled={!canManage}
          className="inline-flex w-fit items-center gap-2 rounded-button bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-primary/20 hover:bg-primary-hover transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
        >
          <Plus className="h-4 w-4" />
          Tambah Permasalahan
        </button>
      </div>

      {/* Filter and Search Bar */}
      <IssueFilterBar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        filterSatker={filterSatker}
        onSatkerChange={(val) => {
          setFilterSatker(val);
          setCurrentPage(1);
        }}
        filterStatus={filterStatus}
        onStatusChange={(val) => {
          setFilterStatus(val);
          setCurrentPage(1);
        }}
        filterPriority={filterPriority}
        onPriorityChange={(val) => {
          setFilterPriority(val);
          setCurrentPage(1);
        }}
        onReset={() => {
          setSearchQuery('');
          setFilterSatker('');
          setFilterStatus('');
          setFilterPriority('');
          setCurrentPage(1);
        }}
        uniqueSatkersWithCode={uniqueSatkersWithCode}
        filteredCount={filteredIssues.length}
        totalCount={items.length}
      />

      <div className="grid gap-4">
        {visibleIssues.map((issue) => {
          const issueProgress = progressItems.filter((p) => p.issue_id === issue.id);
          const isProgressExpanded = expandedProgressIds.has(issue.id);
          const isSourceExpanded = expandedSourceIds.has(issue.id);
          const asset = issue.asset_id != null ? assetById.get(issue.asset_id) : undefined;
          return (
            <IssueCardItem
              key={issue.id}
              issue={issue}
              asset={asset}
              issueProgress={issueProgress}
              isProgressExpanded={isProgressExpanded}
              isSourceExpanded={isSourceExpanded}
              canManage={canManage}
              deletingId={deletingId}
              onToggleProgress={toggleProgress}
              onToggleSource={toggleSourceDetail}
              onOpenMap={openIssueMap}
              onOpenProgress={openProgress}
              onOpenEdit={openEdit}
              onDeleteIssue={deleteSelectedIssue}
              onEditProgress={openEditProgress}
              onDeleteProgress={handleDeleteProgress}
              onOpenDocumentUrl={openSingleDocumentUrl}
            />
          );
        })}
        {filteredIssues.length === 0 && (
          <div className="grid place-items-center rounded-2xl border border-dashed border-border p-8 text-sm font-medium text-secondary bg-white">
            {items.length === 0
              ? 'Belum ada permasalahan aset.'
              : 'Tidak ada permasalahan aset yang sesuai dengan kriteria pencarian/filter.'}
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-border pt-4">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-secondary">
            Tampilkan
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded-2xl border border-border bg-gray-50 px-3 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-primary cursor-pointer"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            data / hal
          </label>
          <span className="text-xs text-secondary font-medium">
            (Menampilkan{' '}
            {filteredIssues.length > 0 ? (effectiveCurrentPage - 1) * itemsPerPage + 1 : 0}-
            {Math.min(effectiveCurrentPage * itemsPerPage, filteredIssues.length)} dari{' '}
            {filteredIssues.length} temuan
            {filteredIssues.length !== items.length ? ` [difilter dari ${items.length}]` : ''})
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={effectiveCurrentPage === 1}
            className="rounded-button bg-white border border-border px-4 py-2 text-xs font-semibold text-primary shadow-sm hover:border-primary disabled:cursor-not-allowed disabled:text-gray-400 cursor-pointer"
          >
            Sebelumnya
          </button>
          <span className="rounded-button bg-white border border-border px-4 py-2 text-xs font-semibold text-foreground shadow-sm">
            Halaman {effectiveCurrentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            disabled={effectiveCurrentPage === totalPages}
            className="rounded-button bg-white border border-border px-4 py-2 text-xs font-semibold text-primary shadow-sm hover:border-primary disabled:cursor-not-allowed disabled:text-gray-400 cursor-pointer"
          >
            Selanjutnya
          </button>
        </div>
      </div>
    </div>
  );
}
