'use client';

import { Eye, FileText, UploadCloud, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { getIssueStageInfo, ISSUE_STAGE_OPTIONS } from '@/lib/issue-stages';
import type { IssueProgress, ProgressDocumentItem } from '@/lib/types';

type IssueProgressModalProps = {
  progressDraft: IssueProgress;
  onUpdateDraft: (patch: Partial<IssueProgress>) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  isSaving: boolean;
  progressFiles: File[];
  existingDocuments: ProgressDocumentItem[];
  onAddDocuments: (fileList: FileList | null) => void;
  onRemoveNewFile: (index: number) => void;
  onRemoveExistingDocument: (index: number) => void;
  onOpenDocumentUrl: (url?: string | null, path?: string | null) => void;
};

export function IssueProgressModal({
  progressDraft,
  onUpdateDraft,
  onSave,
  onClose,
  isSaving,
  progressFiles,
  existingDocuments,
  onAddDocuments,
  onRemoveNewFile,
  onRemoveExistingDocument,
  onOpenDocumentUrl,
}: IssueProgressModalProps) {
  return (
    <div
      className="overflow-hidden rounded-card border border-border bg-white p-6 shadow-sm"
      id="progress-form"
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
            {progressDraft.id > 0
              ? 'Edit Progress & Tindak Lanjut'
              : 'Catat Progress & Tindak Lanjut Masalah'}
          </h3>
          <p className="mt-0.5 text-xs text-secondary">
            {progressDraft.id > 0
              ? 'Perbarui informasi tindak lanjut, catatan hasil, status, atau ganti dokumen pendukung.'
              : 'Catat informasi terbaru temuan/tindak lanjut dan upload dokumen pendukung.'}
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
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Tanggal Progress
            <input
              type="date"
              value={progressDraft.progress_date}
              onChange={(event) => onUpdateDraft({ progress_date: event.target.value })}
              required
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            <span className="flex items-center justify-between">
              <span>Penanggung Jawab</span>
              <span className="text-[11px] font-normal text-secondary">
                (Bisa lebih dari 1 orang, pisahkan koma)
              </span>
            </span>
            <input
              value={progressDraft.responsible_person ?? ''}
              onChange={(event) =>
                onUpdateDraft({ responsible_person: event.target.value })
              }
              placeholder="Contoh: Budi Santoso, Siti Rahma, Tim Hukum BMN"
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-foreground md:col-span-2">
            Informasi Terbaru / Temuan
            <textarea
              value={progressDraft.progress_description}
              onChange={(event) =>
                onUpdateDraft({ progress_description: event.target.value })
              }
              required
              rows={4}
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Catatan Hasil
            <input
              value={progressDraft.result_note ?? ''}
              onChange={(event) => onUpdateDraft({ result_note: event.target.value })}
              placeholder="Opsional"
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Tahap / Status Progress
            <select
              value={getIssueStageInfo(progressDraft.status).key}
              onChange={(event) => onUpdateDraft({ status: event.target.value })}
              className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            >
              {ISSUE_STAGE_OPTIONS.map((stg) => (
                <option key={stg.key} value={stg.key}>
                  {stg.displayLabel}
                </option>
              ))}
            </select>
            <span className="text-[11px] font-medium text-secondary leading-snug">
              {getIssueStageInfo(progressDraft.status).fullTitle} (Bobot {getIssueStageInfo(progressDraft.status).weight}% • Akumulatif {getIssueStageInfo(progressDraft.status).cumulativePct}%)
            </span>
          </label>
        </div>
        <div className="rounded-2xl border border-border bg-white p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h5 className="font-bold text-foreground text-sm">Dokumen Pendukung Progress</h5>
                <p className="mt-0.5 text-xs text-secondary">
                  Upload surat, foto dokumen, berita acara, atau bukti tindak lanjut. Bisa pilih lebih dari 1 dokumen (Maks. 10MB/file).
                </p>
              </div>
            </div>
            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-button bg-info-light px-4 py-2 text-xs font-semibold text-primary hover:bg-info-light/80 transition">
                <UploadCloud className="h-4 w-4" />
                + Tambah Dokumen
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xls,.xlsx"
                  onChange={(event) => {
                    onAddDocuments(event.target.files);
                    event.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {/* List of existing and newly selected documents */}
          {(existingDocuments.length > 0 || progressFiles.length > 0) && (
            <div className="mt-4 space-y-2 border-t border-border pt-3">
              <div className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                Daftar Berkas Terlampir ({existingDocuments.length + progressFiles.length})
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {/* Existing documents */}
                {existingDocuments.map((doc, idx) => (
                  <div
                    key={`existing-${doc.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-gray-50/80 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span className="truncate font-medium text-foreground" title={doc.name}>
                        {doc.name}
                      </span>
                      <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.2 text-[10px] text-slate-600">
                        Tersimpan
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {(doc.url || doc.path) && (
                        <button
                          type="button"
                          onClick={() => onOpenDocumentUrl(doc.url, doc.path)}
                          title="Lihat Dokumen"
                          className="grid h-7 w-7 place-items-center rounded-lg bg-white border border-border text-primary hover:bg-muted transition cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveExistingDocument(idx)}
                        title="Hapus Dokumen"
                        className="grid h-7 w-7 place-items-center rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* New files */}
                {progressFiles.map((file, idx) => (
                  <div
                    key={`new-${file.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span className="truncate font-semibold text-primary" title={file.name}>
                        {file.name}
                      </span>
                      <span className="shrink-0 rounded bg-primary/20 px-1.5 py-0.2 text-[10px] text-primary font-bold">
                        Baru
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          window.open(URL.createObjectURL(file), '_blank', 'noopener,noreferrer')
                        }
                        title="Preview Dokumen Baru"
                        className="grid h-7 w-7 place-items-center rounded-lg bg-white border border-border text-primary hover:bg-muted transition cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveNewFile(idx)}
                        title="Batal Unggah"
                        className="grid h-7 w-7 place-items-center rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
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
            {isSaving ? 'Menyimpan...' : progressDraft.id > 0 ? 'Simpan Perubahan' : 'Simpan Progress'}
          </button>
        </div>
      </form>
    </div>
  );
}

