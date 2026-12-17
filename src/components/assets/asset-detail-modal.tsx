import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { BadgeCheck, Check, Download, Eye, FileText, ImageIcon, MapPin, Maximize2, Pencil, Printer, RotateCcw, Trash2, X } from 'lucide-react';
import { createAssetDocumentPreviewUrl, createAssetPhotoPreviewUrl, createDownloadUrl } from '@/lib/storage';
import { handleAssetImageError } from '@/lib/default-image';
import type { Asset, VerificationStatus } from '@/lib/types';
import { getAssetDisplayName } from '@/lib/satker-utils';
import { normalizeStatus } from './asset-status-badge';
import { ImageSlideshow, SlideshowItem } from './image-slideshow';

const SingleAssetMap = dynamic(() => import('./single-asset-map'), {
  ssr: false,
  loading: () => (
    <div className="flex h-72 w-full items-center justify-center rounded-2xl bg-slate-900 text-sky-400">
      <span className="text-xs font-semibold">Memuat peta lokasi aset...</span>
    </div>
  ),
});

export type DocumentPreview = {
  name: string;
  url?: string | null;
  mimeType?: string;
};

type AssetDetailModalProps = {
  viewingAsset: Asset;
  canApprove: boolean;
  canManage?: boolean;
  previewPhoto: DocumentPreview | null;
  previewDocument: DocumentPreview | null;
  onClose: () => void;
  onOpenPhotoPreview: (name: string, url?: string | null, path?: string | null) => void;
  onOpenDocumentPreview: (name: string, url?: string | null, path?: string | null) => void;
  onClosePhotoPreview: () => void;
  onCloseDocumentPreview: () => void;
  onUpdateVerificationStatus: (asset: Asset, status: VerificationStatus) => void;
  onOpenLargeMap?: (asset: Asset) => void;
  onRenamePhoto?: (filePath: string, newName: string) => Promise<void>;
  onRenameDocument?: (filePath: string, newName: string) => Promise<void>;
  onDeletePhoto?: (filePath: string) => Promise<void>;
};

export function AssetDetailModal({
  viewingAsset,
  canApprove,
  canManage = false,
  previewPhoto,
  previewDocument,
  onClose,
  onOpenPhotoPreview,
  onOpenDocumentPreview,
  onClosePhotoPreview,
  onCloseDocumentPreview,
  onUpdateVerificationStatus,
  onOpenLargeMap,
  onRenamePhoto,
  onRenameDocument,
  onDeletePhoto,
}: AssetDetailModalProps) {
  const [editingAttachment, setEditingAttachment] = useState<{
    kind: 'photo' | 'document';
    index: number;
    filePath: string;
    value: string;
  } | null>(null);
  const [isRenamingAttachment, setIsRenamingAttachment] = useState(false);
  const [deletingPhotoPath, setDeletingPhotoPath] = useState<string | null>(null);
  const [renameError, setRenameError] = useState('');
  const [kibState, setKibState] = useState<{ assetId: number; url: string | null } | null>(null);
  const [isManualLoadingKib, setIsManualLoadingKib] = useState(false);

  const kibUrl = kibState?.assetId === viewingAsset.id ? kibState.url : null;
  const isLoadingKibUrl = isManualLoadingKib || kibState?.assetId !== viewingAsset.id;

  useEffect(() => {
    let active = true;

    fetch(`/api/assets/kib-link?id=${viewingAsset.id}`, { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { url?: string } | null) => {
        if (!active) return;
        setKibState({ assetId: viewingAsset.id, url: data?.url ?? null });
      })
      .catch(() => {
        if (active) setKibState({ assetId: viewingAsset.id, url: null });
      });

    return () => {
      active = false;
    };
  }, [viewingAsset.id]);

  const photoItems = useMemo(() => {
    const names = viewingAsset.photo_names ?? [];
    const urls = viewingAsset.photo_urls ?? [];
    const paths = viewingAsset.photo_paths ?? [];
    const count = Math.max(names.length, urls.length, paths.length);
    if (count > 0) {
      return Array.from({ length: count }, (_, index) => {
        const rawPath = paths[index] ?? (index === 0 ? viewingAsset.primary_photo_path : null) ?? null;
        const resolvedUrl =
          urls[index] ??
          (rawPath ? createAssetPhotoPreviewUrl(rawPath) : null) ??
          (index === 0 ? viewingAsset.primary_photo_url : null) ??
          '';
        const resolvedName = names[index] || rawPath?.split('/').pop() || `Foto Aset ${index + 1}`;
        return {
          name: resolvedName,
          url: resolvedUrl,
          path: rawPath || resolvedUrl || null,
        };
      }).filter((item) => Boolean(item.url));
    }
    if (viewingAsset.primary_photo_url) {
      return [{
        name: getAssetDisplayName(viewingAsset),
        url: viewingAsset.primary_photo_url,
        path: viewingAsset.primary_photo_path ?? viewingAsset.primary_photo_url,
      }];
    }
    return [];
  }, [viewingAsset]);

  const slideshowItems: SlideshowItem[] = useMemo(
    () => photoItems.map((item) => ({ name: item.name, url: item.url })),
    [photoItems]
  );

  async function submitRename() {
    if (!editingAttachment) return;
    const trimmed = editingAttachment.value.trim();
    if (!trimmed) {
      setRenameError('Nama tidak boleh kosong.');
      return;
    }
    setRenameError('');
    setIsRenamingAttachment(true);
    try {
      if (editingAttachment.kind === 'photo' && onRenamePhoto) {
        await onRenamePhoto(editingAttachment.filePath, trimmed);
      } else if (editingAttachment.kind === 'document' && onRenameDocument) {
        await onRenameDocument(editingAttachment.filePath, trimmed);
      }
      setEditingAttachment(null);
    } catch (error) {
      setRenameError(error instanceof Error ? error.message : 'Gagal mengubah nama berkas.');
    } finally {
      setIsRenamingAttachment(false);
    }
  }

  async function handleConfirmDeletePhoto(filePath: string, photoName: string) {
    if (!onDeletePhoto) return;
    if (!window.confirm(`Hapus foto "${photoName}" dari aset ini?`)) return;
    setRenameError('');
    setDeletingPhotoPath(filePath);
    try {
      await onDeletePhoto(filePath);
      if (editingAttachment?.kind === 'photo' && editingAttachment.filePath === filePath) {
        setEditingAttachment(null);
      }
    } catch (error) {
      setRenameError(error instanceof Error ? error.message : 'Gagal menghapus foto.');
    } finally {
      setDeletingPhotoPath(null);
    }
  }

  const activePhotoIndex = useMemo(() => {
    if (!previewPhoto) return 0;
    const index = slideshowItems.findIndex((item) => item.name === previewPhoto.name);
    return index >= 0 ? index : 0;
  }, [previewPhoto, slideshowItems]);

  return (
    <div className="overflow-hidden rounded-[24px] border border-[#F3F4F3] bg-white p-6 shadow-xs" id="asset-detail-page">
      <div className="mb-6 flex flex-col gap-4 border-b border-[#F3F4F3] pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#165DFF] hover:underline cursor-pointer"
          >
            ← Kembali ke Data Aset Universitas / LLDIKTI
          </button>
          <span className="inline-block rounded-full bg-[#165DFF]/10 px-3 py-1 text-[11px] font-bold text-[#165DFF] mb-1">
            {viewingAsset.verification_status === 'menunggu_verifikasi' ? 'Usulan Data Aset Baru' : 'Detail Aset Terdaftar'}
          </span>
          <h3 className="text-xl font-bold text-[#080C1A]">{getAssetDisplayName(viewingAsset)}</h3>
          <p className="mt-0.5 text-xs font-medium text-[#6A7686]">
            {viewingAsset.asset_code} • {viewingAsset.asset_type === 'land' ? 'Tanah' : 'Bangunan'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canApprove && viewingAsset.verification_status === 'menunggu_verifikasi' && (
            <button
              type="button"
              onClick={() => onUpdateVerificationStatus(viewingAsset, 'terverifikasi')}
              className="inline-flex items-center gap-1.5 rounded-[50px] bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              <BadgeCheck className="h-4 w-4" /> Approve
            </button>
          )}
          {canApprove && viewingAsset.verification_status === 'menunggu_verifikasi' && (
            <button
              type="button"
              onClick={() => onUpdateVerificationStatus(viewingAsset, 'revisi')}
              className="inline-flex items-center gap-1.5 rounded-[50px] bg-amber-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-600 transition"
            >
              <RotateCcw className="h-4 w-4" /> Minta Revisi
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] text-[#6A7686] hover:bg-[#F3F4F3] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Primary Detail Grid */}
      <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-4">
        {[
          ['Kampus', viewingAsset.campus_name],
          ['Unit / Fakultas', viewingAsset.faculty_or_unit],
          ['Alamat Lokasi', viewingAsset.alamat || viewingAsset.address],
          ['Status Sertifikasi', viewingAsset.status_sertifikasi || viewingAsset.ownership_status],
          ['Nilai Perolehan Pertama', viewingAsset.nilai_perolehan_pertama !== null && viewingAsset.nilai_perolehan_pertama !== undefined ? `Rp ${Number(viewingAsset.nilai_perolehan_pertama).toLocaleString('id-ID')}` : (viewingAsset.nilai_perolehan ? `Rp ${Number(viewingAsset.nilai_perolehan).toLocaleString('id-ID')}` : null)],
          ['Luas Bangunan', viewingAsset.luas_bangunan ? `${viewingAsset.luas_bangunan} m²` : null],
          ['No. PSP', viewingAsset.no_psp],
          ['Kondisi Aset', viewingAsset.condition_status],
          ['Status Verifikasi', normalizeStatus(viewingAsset.verification_status)],
          ['Latitude', viewingAsset.latitude?.toString()],
          ['Longitude', viewingAsset.longitude?.toString()],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#F3F4F3] bg-[#F9FAFB] p-4">
            <p className="text-[11px] font-semibold text-[#6A7686]">{label}</p>
            <p className="mt-1 text-xs font-bold text-[#080C1A]">{value || '-'}</p>
          </div>
        ))}
      </div>

      {/* Map Section (Medium Size) */}
      <div className="mt-6 rounded-[20px] border border-sky-100 bg-sky-50/40 p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h5 className="flex items-center gap-2 font-bold text-[#080C1A] text-sm">
              <MapPin className="h-4 w-4 text-[#165DFF]" /> Lokasi & Peta Aset (Tampilan Sedang)
            </h5>
            <p className="mt-0.5 text-xs text-[#6A7686]">Posisi koordinat dan luasan polygon area aset di peta.</p>
          </div>
          {onOpenLargeMap && (
            <button
              type="button"
              onClick={() => onOpenLargeMap(viewingAsset)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#165DFF] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Perbesar Peta (Layar Besar)
            </button>
          )}
        </div>
        <SingleAssetMap asset={viewingAsset} height="h-72 sm:h-80" />
      </div>

      {/* Attachments Section */}
      {renameError && (
        <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
          {renameError}
        </div>
      )}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-[20px] border border-[#F3F4F3] bg-[#F9FAFB] p-5">
          <h5 className="flex items-center gap-2 font-bold text-[#080C1A] text-sm">
            <ImageIcon className="h-4 w-4 text-[#165DFF]" /> Foto Dokumentasi Aset ({photoItems.length})
          </h5>
          {photoItems.length > 0 ? (
            <div className="mt-3 space-y-2">
              {photoItems.map((item, index) => {
                const isEditing = editingAttachment?.kind === 'photo' && editingAttachment.index === index;
                return (
                  <div
                    key={`${item.path ?? item.name}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#080C1A] transition hover:border-[#165DFF]"
                  >
                    {isEditing ? (
                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        <input
                          type="text"
                          value={editingAttachment.value}
                          disabled={isRenamingAttachment}
                          onChange={(e) => setEditingAttachment({ ...editingAttachment, value: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void submitRename();
                            } else if (e.key === 'Escape') {
                              setEditingAttachment(null);
                              setRenameError('');
                            }
                          }}
                          autoFocus
                          className="min-w-0 flex-1 rounded-lg border border-[#165DFF] bg-white px-2.5 py-1 text-xs font-semibold text-[#080C1A] outline-none"
                        />
                        <button
                          type="button"
                          disabled={isRenamingAttachment}
                          onClick={() => void submitRename()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          title="Simpan Nama"
                        >
                          <Check className="h-3.5 w-3.5" /> Simpan
                        </button>
                        <button
                          type="button"
                          disabled={isRenamingAttachment}
                          onClick={() => {
                            setEditingAttachment(null);
                            setRenameError('');
                          }}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] text-[#6A7686] hover:bg-[#F3F4F3] cursor-pointer"
                          title="Batal"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenPhotoPreview(item.name, item.url, item.path)}
                          className="min-w-0 flex-1 truncate text-left hover:text-[#165DFF] cursor-pointer"
                          title={item.name}
                        >
                          {item.name}
                        </button>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenPhotoPreview(item.name, item.url, item.path)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#165DFF]/10 px-2.5 py-1 text-[11px] font-bold text-[#165DFF] hover:bg-[#165DFF] hover:text-white transition cursor-pointer"
                            title="Lihat Slideshow Foto"
                          >
                            <Eye className="h-3.5 w-3.5" /> Lihat
                          </button>
                          {canManage && onRenamePhoto && item.path && (
                            <button
                              type="button"
                              onClick={() => {
                                setRenameError('');
                                setEditingAttachment({ kind: 'photo', index, filePath: item.path!, value: item.name });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-1 text-[11px] font-bold text-[#6A7686] hover:border-[#165DFF] hover:text-[#165DFF] transition cursor-pointer"
                              title="Ubah Nama Foto"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Rename
                            </button>
                          )}
                          <a
                            href={createDownloadUrl(item.url, item.name)}
                            download={item.name}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white transition"
                            title="Unduh Foto"
                          >
                            <Download className="h-3.5 w-3.5" /> Unduh
                          </a>
                          {canManage && onDeletePhoto && item.path && (
                            <button
                              type="button"
                              disabled={deletingPhotoPath === item.path}
                              onClick={() => void handleConfirmDeletePhoto(item.path!, item.name)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-600 hover:text-white transition cursor-pointer disabled:opacity-50"
                              title="Hapus Foto"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Hapus
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-xs font-medium text-[#6A7686]">Belum ada foto aset yang diupload.</p>
          )}
        </div>

        <div className="rounded-[20px] border border-[#F3F4F3] bg-[#F9FAFB] p-5">
          <h5 className="flex items-center gap-2 font-bold text-[#080C1A] text-sm">
            <FileText className="h-4 w-4 text-[#165DFF]" /> Dokumen Pendukung & Legalitas ({viewingAsset.document_names?.length ?? 0})
          </h5>
          {(viewingAsset.document_names?.length ?? 0) > 0 ? (
            <div className="mt-3 space-y-2">
              {viewingAsset.document_names?.map((name, index) => {
                const docPath = viewingAsset.document_paths?.[index] ?? null;
                const url = viewingAsset.document_urls?.[index] || (docPath ? createAssetDocumentPreviewUrl(docPath) : null);
                const isEditing = editingAttachment?.kind === 'document' && editingAttachment.index === index;
                return (
                  <div
                    key={`${docPath ?? name}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#080C1A] transition hover:border-[#165DFF]"
                  >
                    {isEditing ? (
                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        <input
                          type="text"
                          value={editingAttachment.value}
                          disabled={isRenamingAttachment}
                          onChange={(e) => setEditingAttachment({ ...editingAttachment, value: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void submitRename();
                            } else if (e.key === 'Escape') {
                              setEditingAttachment(null);
                              setRenameError('');
                            }
                          }}
                          autoFocus
                          className="min-w-0 flex-1 rounded-lg border border-[#165DFF] bg-white px-2.5 py-1 text-xs font-semibold text-[#080C1A] outline-none"
                        />
                        <button
                          type="button"
                          disabled={isRenamingAttachment}
                          onClick={() => void submitRename()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          title="Simpan Nama"
                        >
                          <Check className="h-3.5 w-3.5" /> Simpan
                        </button>
                        <button
                          type="button"
                          disabled={isRenamingAttachment}
                          onClick={() => {
                            setEditingAttachment(null);
                            setRenameError('');
                          }}
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] text-[#6A7686] hover:bg-[#F3F4F3] cursor-pointer"
                          title="Batal"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenDocumentPreview(name, url, docPath)}
                          className="min-w-0 flex-1 truncate text-left hover:text-[#165DFF] cursor-pointer"
                          title={name}
                        >
                          {name}
                        </button>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {url ? (
                            <>
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#165DFF]/10 px-2.5 py-1 text-[11px] font-bold text-[#165DFF] hover:bg-[#165DFF] hover:text-white transition"
                                title="Buka Dokumen di Tab Baru"
                              >
                                <Eye className="h-3.5 w-3.5" /> Buka
                              </a>
                              {canManage && onRenameDocument && (docPath || url) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenameError('');
                                    setEditingAttachment({ kind: 'document', index, filePath: docPath || url, value: name });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-1 text-[11px] font-bold text-[#6A7686] hover:border-[#165DFF] hover:text-[#165DFF] transition cursor-pointer"
                                  title="Ubah Nama Dokumen"
                                >
                                  <Pencil className="h-3.5 w-3.5" /> Rename
                                </button>
                              )}
                              <a
                                href={createDownloadUrl(url, name)}
                                download={name}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white transition"
                                title="Unduh Dokumen"
                              >
                                <Download className="h-3.5 w-3.5" /> Unduh
                              </a>
                            </>
                          ) : (
                            <span className="shrink-0 text-[#6A7686]">File lokal</span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-xs font-medium text-[#6A7686]">Belum ada dokumen pendukung yang diupload.</p>
          )}
        </div>
      </div>

      {/* Photo Slideshow Showcase */}
      {previewPhoto?.url && slideshowItems.length > 0 && (
        <ImageSlideshow
          items={slideshowItems}
          initialIndex={activePhotoIndex}
          onClose={onClosePhotoPreview}
        />
      )}

      {/* Document Preview Panel */}
      {previewDocument?.url && (
        <div className="mt-6 rounded-[20px] border border-[#F3F4F3] bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h5 className="font-bold text-[#080C1A] text-sm">Preview Dokumen</h5>
              <p className="mt-0.5 text-xs text-[#6A7686]">{previewDocument.name}</p>
            </div>
            <button
              type="button"
              onClick={onCloseDocumentPreview}
              className="grid h-8 w-8 place-items-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] text-[#6A7686]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mb-3 flex flex-wrap gap-2">
            <a
              href={previewDocument.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[50px] bg-[#165DFF]/10 px-4 py-2 text-xs font-semibold text-[#165DFF] hover:bg-[#165DFF] hover:text-white transition"
            >
              <Eye className="h-4 w-4" /> Buka di Tab Baru
            </a>
            <a
              href={createDownloadUrl(previewDocument.url, previewDocument.name)}
              download={previewDocument.name}
              className="inline-flex items-center gap-1.5 rounded-[50px] bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
            >
              <Download className="h-4 w-4" /> Unduh Dokumen
            </a>
          </div>
          {previewDocument.mimeType?.startsWith('image/') ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={previewDocument.url} src={previewDocument.url} alt={previewDocument.name} onError={handleAssetImageError} className="max-h-[500px] w-full rounded-2xl border border-[#F3F4F3] object-contain bg-[#F9FAFB]" />
          ) : previewDocument.mimeType === 'application/pdf' ? (
            <iframe title={`Preview ${previewDocument.name}`} src={previewDocument.url} className="h-[500px] w-full rounded-2xl border border-[#F3F4F3] bg-[#F9FAFB]" />
          ) : (
            <div className="rounded-2xl border border-[#F3F4F3] bg-[#F9FAFB] p-4 text-xs font-semibold text-[#6A7686]">
              Format dokumen tidak dapat ditampilkan langsung di browser. Silakan klik tombol buka di atas.
            </div>
          )}
        </div>
      )}
      {/* Bottom Right Action Bar: Cetak KIB */}
      <div className="mt-6 flex items-center justify-end border-t border-[#F3F4F3] pt-4">
        {kibUrl ? (
          <a
            href={kibUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-[50px] bg-[#165DFF] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#165DFF]/20 hover:bg-blue-700 transition cursor-pointer"
            title="Buka halaman cetak Kartu Identitas Barang (KIB) A4 dengan URL terenkripsi"
          >
            <Printer className="h-4 w-4" /> Cetak KIB
          </a>
        ) : (
          <button
            type="button"
            disabled={isLoadingKibUrl}
            onClick={async () => {
              setIsManualLoadingKib(true);
              try {
                const res = await fetch(`/api/assets/kib-link?id=${viewingAsset.id}`, { credentials: 'same-origin' });
                const data = (await res.json().catch(() => null)) as { url?: string } | null;
                if (res.ok && data?.url) {
                  setKibState({ assetId: viewingAsset.id, url: data.url });
                  window.open(data.url, '_blank', 'noopener,noreferrer');
                }
              } finally {
                setIsManualLoadingKib(false);
              }
            }}
            className="inline-flex items-center gap-2 rounded-[50px] bg-[#165DFF] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#165DFF]/20 hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            title="Menyiapkan tautan cetak KIB terenkripsi"
          >
            <Printer className="h-4 w-4" /> {isLoadingKibUrl ? 'Menyiapkan KIB...' : 'Cetak KIB'}
          </button>
        )}
      </div>
    </div>
  );
}
