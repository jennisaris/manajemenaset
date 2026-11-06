'use client';

import { Eye, FileText, MapPinned, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Asset, AssetIssue, IssueProgress } from '@/lib/types';
import { formatDateIndo } from '@/lib/date-utils';
import { formatKodeSatker } from '@/lib/satker-utils';
import { IssueProgressBar } from './issue-progress-bar';

type IssueCardItemProps = {
  issue: AssetIssue;
  asset?: Asset;
  issueProgress: IssueProgress[];
  isProgressExpanded: boolean;
  isSourceExpanded: boolean;
  canManage: boolean;
  deletingId: number | null;
  onToggleProgress: (id: number) => void;
  onToggleSource: (id: number) => void;
  onOpenMap: (issue: AssetIssue) => void;
  onOpenProgress: (issue: AssetIssue) => void;
  onOpenEdit: (issue: AssetIssue) => void;
  onDeleteIssue: (issue: AssetIssue) => void;
  onEditProgress: (progress: IssueProgress) => void;
  onDeleteProgress: (progress: IssueProgress) => void;
  onOpenDocumentUrl: (url?: string | null, path?: string | null) => void;
};

export function IssueCardItem({
  issue,
  asset,
  issueProgress,
  isProgressExpanded,
  isSourceExpanded,
  canManage,
  deletingId,
  onToggleProgress,
  onToggleSource,
  onOpenMap,
  onOpenProgress,
  onOpenEdit,
  onDeleteIssue,
  onEditProgress,
  onDeleteProgress,
  onOpenDocumentUrl,
}: IssueCardItemProps) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0 pr-4">
          <h4 className="font-bold text-foreground text-base">{issue.issue_title}</h4>
          {issue.description ? (
            <div className="mt-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs text-slate-700 leading-relaxed whitespace-pre-line break-words">
              <span className="font-semibold text-slate-900 block text-[11px] uppercase tracking-wider mb-1">
                Uraian Temuan:
              </span>
              {issue.description}
            </div>
          ) : null}
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-secondary">
            <span className="font-bold text-slate-800 flex items-center gap-1.5">
              🏛️ {asset?.campus_name ?? 'Universitas / LLDIKTI belum diisi'}
            </span>
            {formatKodeSatker(asset?.kode_satker) ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                <span className="text-[9px] uppercase tracking-wider text-indigo-400 font-semibold">
                  Kode Satker:
                </span>
                {formatKodeSatker(asset?.kode_satker)}
              </span>
            ) : null}
            <span className="text-slate-300">•</span>
            <span>{asset?.asset_name ?? `Aset #${issue.asset_id}`}</span>
            <span className="text-slate-300">•</span>
            <span className="capitalize">{issue.issue_type.replaceAll('_', ' ')}</span>
            <span className="text-slate-300">•</span>
            <span>
              Prioritas <strong className="text-foreground uppercase">{issue.priority}</strong>
            </span>
            <span className="text-slate-300">•</span>
            <span>Temuan: {formatDateIndo(issue.found_date)}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <button
            onClick={() => onOpenMap(issue)}
            title="Lihat Lokasi Masalah di Peta"
            className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100/90 text-slate-700 border border-slate-200/60 transition hover:bg-[#165DFF] hover:text-white hover:border-[#165DFF] cursor-pointer"
          >
            <MapPinned className="h-4 w-4" />
          </button>
          <button
            onClick={() => onOpenProgress(issue)}
            disabled={!canManage}
            title="Catat Progress Masalah"
            className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100/90 text-slate-700 border border-slate-200/60 transition hover:bg-[#165DFF] hover:text-white hover:border-[#165DFF] disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            onClick={() => onOpenEdit(issue)}
            disabled={!canManage}
            title="Edit Masalah"
            className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100/90 text-slate-700 border border-slate-200/60 transition hover:bg-[#165DFF] hover:text-white hover:border-[#165DFF] disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDeleteIssue(issue)}
            disabled={!canManage || deletingId === issue.id}
            title={deletingId === issue.id ? 'Sedang Menghapus...' : 'Hapus Masalah'}
            className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100/90 text-slate-700 border border-slate-200/60 transition hover:bg-rose-600 hover:text-white hover:border-rose-600 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar Status */}
      <IssueProgressBar status={issue.status} />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-secondary">
          {issueProgress.length} tindak lanjut recorded
        </span>
        <button
          type="button"
          onClick={() => onToggleProgress(issue.id)}
          className="rounded-full bg-info-light px-3 py-1 text-xs font-semibold text-primary hover:bg-info-light/80 transition cursor-pointer"
        >
          {isProgressExpanded ? 'Sembunyikan tindak lanjut' : 'Tampilkan tindak lanjut'}
        </button>
        {issue.source_data && (
          <button
            type="button"
            onClick={() => onToggleSource(issue.id)}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
          >
            {isSourceExpanded ? 'Sembunyikan detail Excel' : 'Lihat detail Excel'}
          </button>
        )}
      </div>

      {isSourceExpanded && issue.source_data && (
        <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h5 className="text-xs font-bold text-foreground uppercase tracking-wide">
              Detail Sumber DIM BMN
            </h5>
            <span className="text-[11px] font-medium text-secondary">
              Baris Excel {issue.source_row_no ?? '-'}
            </span>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {Object.entries(issue.source_data).map(([label, value]) => (
              <div key={label} className="rounded-xl border border-indigo-100 bg-white p-3">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  {label}
                </div>
                <div className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed text-slate-700">
                  {value || '-'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isProgressExpanded && (
        <div className="mt-4 rounded-2xl border border-border bg-gray-50/70 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h5 className="text-xs font-bold text-foreground uppercase tracking-wide">
              Tindak Lanjut / Progress
            </h5>
            {issueProgress.length > 0 && (
              <span className="text-xs text-secondary font-medium">Terbaru di atas</span>
            )}
          </div>
          {issueProgress.length > 0 ? (
            <div className="grid gap-2">
              {issueProgress.map((progress) => (
                <div
                  key={progress.id}
                  className="rounded-2xl border border-border bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <p className="text-xs font-bold text-primary">
                        {formatDateIndo(progress.progress_date)} • {progress.status.replaceAll('_', ' ')}
                      </p>
                      <p className="text-xs font-medium leading-relaxed text-foreground whitespace-pre-line">
                        {progress.progress_description}
                      </p>

                      {/* Multiple PJ Tags */}
                      {progress.responsible_person && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="text-[11px] font-bold text-secondary">PJ:</span>
                          {progress.responsible_person
                            .split(',')
                            .map((p) => p.trim())
                            .filter(Boolean)
                            .map((person, pIdx) => (
                              <span
                                key={`pj-${progress.id}-${pIdx}`}
                                className="inline-flex items-center rounded-md bg-slate-100 border border-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                              >
                                👤 {person}
                              </span>
                            ))}
                        </div>
                      )}

                      {progress.result_note && (
                        <p className="text-xs text-secondary">Catatan: {progress.result_note}</p>
                      )}

                      {/* Multiple Documents List */}
                      {((progress.documents && progress.documents.length > 0) ||
                        progress.document_path ||
                        progress.document_url) && (
                        <div className="mt-2 flex flex-wrap gap-2 pt-1 border-t border-slate-100">
                          {(progress.documents && progress.documents.length > 0
                            ? progress.documents
                            : [
                                {
                                  name: progress.document_name || 'Dokumen Progress',
                                  path: progress.document_path,
                                  url:
                                    progress.document_url ||
                                    (progress.document_path
                                      ? `/uploads/${progress.document_path}`
                                      : null),
                                },
                              ]
                          ).map((doc, dIdx) => (
                            <button
                              key={`doc-${progress.id}-${dIdx}`}
                              type="button"
                              onClick={() => onOpenDocumentUrl(doc.url, doc.path)}
                              title={`Buka Dokumen: ${doc.name}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 transition cursor-pointer"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span className="truncate max-w-[180px]">{doc.name}</span>
                              <Eye className="h-3 w-3 opacity-70" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditProgress(progress)}
                            title="Edit Tindak Lanjut"
                            className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100/90 text-slate-700 border border-slate-200/60 transition hover:bg-[#165DFF] hover:text-white hover:border-[#165DFF] shrink-0 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProgress(progress)}
                            title="Hapus Tindak Lanjut"
                            className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100/90 text-rose-600 border border-slate-200/60 transition hover:bg-rose-600 hover:text-white hover:border-rose-600 shrink-0 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-white p-4 text-xs text-center font-medium text-secondary">
              Belum ada tindak lanjut untuk temuan ini.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

