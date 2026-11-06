'use client';

import { X } from 'lucide-react';
import type { FormEvent } from 'react';
import type { Asset, AssetIssue } from '@/lib/types';
import { formatDateForInput } from '@/lib/date-utils';
import { getIssueStageInfo, ISSUE_STAGE_OPTIONS } from '@/lib/issue-stages';
import { AssetAutocompleteInput } from '@/components/asset-autocomplete-input';

const issueTypes = [
  'sengketa_tanah',
  'klaim_pihak_ketiga',
  'dokumen_bermasalah',
  'batas_lahan_tidak_jelas',
  'utilisasi_tidak_sesuai',
  'bangunan_rusak',
  'aset_dikuasai_pihak_lain',
  'konflik_kontrak',
  'lainnya',
];

const priorityOptions = ['rendah', 'sedang', 'tinggi', 'mendesak'];

type IssueFormModalProps = {
  assets: Asset[];
  draft: AssetIssue;
  onUpdateDraft: (patch: Partial<AssetIssue>) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  isSaving: boolean;
  isEditMode: boolean;
};

export function IssueFormModal({
  assets,
  draft,
  onUpdateDraft,
  onSave,
  onClose,
  isSaving,
  isEditMode,
}: IssueFormModalProps) {
  return (
    <div
      className="overflow-hidden rounded-card border border-border bg-white p-6 shadow-sm"
      id="issue-form"
    >
      <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            ← Kembali ke Daftar Permasalahan
          </button>
          <h3 className="text-xl font-bold text-foreground">
            {isEditMode ? 'Edit Permasalahan Aset' : 'Tambah Permasalahan Aset Baru'}
          </h3>
          <p className="mt-0.5 text-xs text-secondary">
            Isi formulir rincian permasalahan, prioritas, jenis, dan tanggal temuan.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-gray-50 text-secondary hover:bg-muted transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={onSave} className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="grid gap-1.5 text-xs font-medium text-foreground">
            <span>Pilih Aset (Ketik Kode / Nama untuk mencari)</span>
            <AssetAutocompleteInput
              assets={assets}
              selectedAssetId={draft.asset_id}
              onSelectAsset={(id) => onUpdateDraft({ asset_id: id })}
            />
          </div>
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Judul
            <input
              value={draft.issue_title}
              onChange={(event) => onUpdateDraft({ issue_title: event.target.value })}
              required
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Jenis
            <select
              value={draft.issue_type}
              onChange={(event) => onUpdateDraft({ issue_type: event.target.value })}
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            >
              {issueTypes.map((type) => (
                <option key={type} value={type}>
                  {type.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Tanggal Temuan
            <input
              type="date"
              value={formatDateForInput(draft.found_date)}
              onChange={(event) =>
                onUpdateDraft({ found_date: event.target.value || null })
              }
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Prioritas
            <select
              value={draft.priority}
              onChange={(event) => onUpdateDraft({ priority: event.target.value })}
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            >
              {priorityOptions.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Tahap Penanganan
            <select
              value={getIssueStageInfo(draft.status).key}
              onChange={(event) => onUpdateDraft({ status: event.target.value })}
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            >
              {ISSUE_STAGE_OPTIONS.map((stg) => (
                <option key={stg.key} value={stg.key}>
                  {stg.displayLabel}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-1.5 text-xs font-medium text-foreground">
          <label htmlFor="uraian-temuan" className="flex items-center justify-between font-semibold">
            <span>Uraian Temuan</span>
            <span className="text-secondary font-normal text-[11px]">
              (Deskripsi detail temuan permasalahan)
            </span>
          </label>
          <textarea
            id="uraian-temuan"
            rows={4}
            value={draft.description ?? ''}
            onChange={(event) => onUpdateDraft({ description: event.target.value })}
            placeholder="Tuliskan uraian temuan permasalahan aset secara lengkap..."
            className="w-full rounded-2xl border border-border bg-white p-3 text-xs font-normal text-foreground placeholder:text-slate-400 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-y"
          />
        </div>
        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-button border border-border bg-white px-5 py-2.5 text-xs font-semibold text-secondary hover:bg-muted transition cursor-pointer"
          >
            Batal
          </button>
          <button
            disabled={isSaving}
            className="rounded-button bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-primary/20 hover:bg-primary-hover transition disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Masalah'}
          </button>
        </div>
      </form>
    </div>
  );
}
