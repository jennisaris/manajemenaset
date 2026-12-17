'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Info, X } from 'lucide-react';
import type { Asset, AssetIssue, Satker } from '@/lib/types';
import { formatDateForInput } from '@/lib/date-utils';
import { getIssueStageInfo, ISSUE_STAGE_OPTIONS } from '@/lib/issue-stages';
import {
  ISSUE_PRIORITY_OPTIONS,
  normalizePriorityLabel,
} from '@/lib/issue-format';
import { extract6DigitKodeSatker, getCanonicalSatkerName } from '@/lib/satker-utils';
import { classifySatkerType } from '@/components/bmn-issue-inventory-dashboard';
import { AssetAutocompleteInput } from '@/components/asset-autocomplete-input';
import { SatkerAutocompleteInput } from '@/components/satker-autocomplete-input';

const KATEGORI_KASUS_OPTIONS = ['Administrasi', 'Sengketa', 'Perkara Hukum'] as const;
const KATEGORI_2_OPTIONS = ['Pengelolaan BMN', 'Penatausahaan BMN'] as const;

const SATUAN_SUGGESTIONS = ['m2', 'Ha', 'Unit', 'Unit/NUP', 'Paket Pekerjaan', 'm3', 'meter'];
const JENIS_PENGELOLAAN_SUGGESTIONS = [
  'Penetapan Status Penggunaan',
  'Pengamanan Administrasi',
  'Pengamanan Fisik',
  'Pengamanan Hukum',
  'Pengawasan dan Pengendalian',
  'Alih Status Penggunaan',
  'Penggunaan Sementara',
  'Sewa',
  'Pinjam Pakai',
  'Hibah',
  'Tukar Menukar',
  'Pemindahtanganan Penjualan',
  'Pemusnahan Penghapusan',
  'Konstruksi Dalam Pengerjaan',
  'Koreksi Pencatatan',
];
const KATEGORI_1_SUGGESTIONS = [
  'Inventarisasi BMN',
  'Penggunaan BMN',
  'Pemanfaatan BMN',
  'Pengamanan dan Pemeliharaan',
  'Pemindahtanganan BMN',
  'Pemusnahan/ Penghapusan BMN',
  'Pembukuan BMN',
  'Laporan WASDAL',
  'Pemanfaatan/Pemindahtanganan BMN',
];
const UNIT_PJ_SUGGESTIONS = [
  'Biro Keuangan dan BMN',
  'Biro Hukum',
  'Inspektorat Jenderal',
  'Direktorat Jenderal Pendidikan Tinggi',
  'Sekretariat Jenderal',
];
const PERIODE_SUGGESTIONS = ['SMT I', 'SMT II', '2025', '2026', 'Proses'];
const INDIKATOR_SUGGESTIONS = ['Lv 1 - Sukar', 'Lv 2 - Proses', 'Lv 3 - Mudah', 'Selesai'];

function getAssetTypeLabel(asset: Asset | null): string {
  if (!asset) return 'Lainnya';
  if (asset.asset_type === 'building') return 'Bangunan';
  if (asset.asset_type === 'land') return 'Tanah';
  return 'Lainnya';
}

type IssueFormModalProps = {
  assets: Asset[];
  draft: AssetIssue;
  onUpdateDraft: (patch: Partial<AssetIssue>) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  isSaving: boolean;
  isEditMode: boolean;
};

const inputCls =
  'rounded-2xl border border-border bg-white px-3.5 py-2.5 text-xs font-medium text-foreground placeholder:text-slate-400 outline-none focus:border-primary transition-all';
const textareaCls =
  'w-full rounded-2xl border border-border bg-white p-3 text-xs font-normal text-foreground placeholder:text-slate-400 outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-y';
const readOnlyCls =
  'rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-2 text-xs font-semibold text-slate-800 outline-none cursor-default';

export function IssueFormModal({
  assets,
  draft,
  onUpdateDraft,
  onSave,
  onClose,
  isSaving,
  isEditMode,
}: IssueFormModalProps) {
  const initialLinkedAsset = useMemo(
    () => (draft.asset_id !== null ? assets.find((a) => a.id === draft.asset_id) ?? null : null),
    [assets, draft.asset_id]
  );

  const [selectedSatkerCode, setSelectedSatkerCode] = useState<string>(
    () =>
      extract6DigitKodeSatker(draft.source_kode_satker) ||
      draft.source_kode_satker ||
      extract6DigitKodeSatker(initialLinkedAsset?.kode_satker) ||
      initialLinkedAsset?.kode_satker ||
      ''
  );
  const [selectedSatkerName, setSelectedSatkerName] = useState<string>(
    () =>
      draft.source_satker ||
      initialLinkedAsset?.nama_satker ||
      initialLinkedAsset?.campus_name ||
      ''
  );
  const [isOtherAsset, setIsOtherAsset] = useState<boolean>(
    () => isEditMode && draft.asset_id === null
  );
  const [validationError, setValidationError] = useState<string>('');

  const satkerDisplayValue = useMemo(() => {
    if (selectedSatkerCode && selectedSatkerName) {
      return `${selectedSatkerCode} - ${selectedSatkerName}`;
    }
    return selectedSatkerCode || selectedSatkerName || '';
  }, [selectedSatkerCode, selectedSatkerName]);

  const hasSelectedSatker = Boolean(selectedSatkerCode || selectedSatkerName);

  const satkerAssets = useMemo(() => {
    if (!hasSelectedSatker) return [];
    const targetCode6 = extract6DigitKodeSatker(selectedSatkerCode);
    const targetCanonical = selectedSatkerName ? getCanonicalSatkerName(selectedSatkerName).toLowerCase() : '';

    return assets.filter((asset) => {
      const assetCode6 = extract6DigitKodeSatker(asset.kode_satker);
      if (targetCode6 && assetCode6 && assetCode6 === targetCode6) return true;
      if (selectedSatkerCode && asset.kode_satker && asset.kode_satker === selectedSatkerCode) return true;
      if (targetCanonical) {
        const assetSatker = getCanonicalSatkerName(asset.nama_satker || asset.campus_name).toLowerCase();
        if (assetSatker && assetSatker === targetCanonical) return true;
      }
      return false;
    });
  }, [assets, hasSelectedSatker, selectedSatkerCode, selectedSatkerName]);

  const selectedAsset = useMemo(
    () => (!isOtherAsset && draft.asset_id !== null ? satkerAssets.find((a) => a.id === draft.asset_id) ?? initialLinkedAsset : null),
    [draft.asset_id, initialLinkedAsset, isOtherAsset, satkerAssets]
  );

  const showReadOnlyPanel = Boolean(selectedAsset || isOtherAsset);

  const normalizedPriority = normalizePriorityLabel(draft.priority);
  const priorityList = useMemo(() => {
    const base = [...ISSUE_PRIORITY_OPTIONS] as string[];
    if (normalizedPriority && !base.includes(normalizedPriority)) {
      base.unshift(normalizedPriority);
    }
    return base;
  }, [normalizedPriority]);

  function handleSatkerChange(val: string, item?: Satker) {
    setValidationError('');
    if (!val.trim()) {
      setSelectedSatkerCode('');
      setSelectedSatkerName('');
      setIsOtherAsset(false);
      onUpdateDraft({
        source_kode_satker: null,
        source_satker: null,
        jenis_satker: null,
        asset_id: null,
        jenis_barang: null,
        nama_barang: null,
        nup: null,
      });
      return;
    }

    const nextCode = item?.kode_satker ?? extract6DigitKodeSatker(val) ?? val.trim();
    const nextName = item?.nama_satker ?? val.trim();
    const inferredJenisSatker = classifySatkerType(nextName);
    setSelectedSatkerCode(nextCode);
    setSelectedSatkerName(nextName);
    setIsOtherAsset(false);

    onUpdateDraft({
      source_kode_satker: nextCode,
      source_satker: nextName,
      jenis_satker: inferredJenisSatker,
      asset_id: null,
      jenis_barang: null,
      nama_barang: null,
      nup: null,
    });
  }

  function handleSelectAsset(assetId: number) {
    setValidationError('');
    setIsOtherAsset(false);
    const picked = satkerAssets.find((a) => a.id === assetId) ?? assets.find((a) => a.id === assetId) ?? null;
    const autoArea =
      picked?.asset_type === 'land'
        ? picked.luas_tanah_seluruhnya ?? null
        : picked?.luas_bangunan ?? picked?.luas_tapak_bangunan ?? null;
    const autoDok = picked?.no_sertifikat
      ? `${picked.jenis_sertipikat || picked.status_sertifikasi || 'Sertifikat'} - ${picked.no_sertifikat}`
      : picked?.status_sertifikasi || picked?.ownership_status || null;

    onUpdateDraft({
      asset_id: assetId,
      source_kode_satker: selectedSatkerCode || extract6DigitKodeSatker(picked?.kode_satker) || picked?.kode_satker || null,
      source_satker: selectedSatkerName || picked?.nama_satker || picked?.campus_name || null,
      jenis_barang: getAssetTypeLabel(picked),
      nama_barang: picked?.nama_barang || picked?.merk || picked?.asset_name || null,
      nup: picked?.nup != null ? String(picked.nup) : null,
      qty_luas: draft.qty_luas ?? (autoArea != null ? Number(autoArea) : null),
      satuan: draft.satuan || (autoArea != null ? 'm2' : null),
      lokasi: draft.lokasi || picked?.alamat || picked?.address || null,
      dokumen_kepemilikan: draft.dokumen_kepemilikan || autoDok,
    });
  }

  function handleSelectOther() {
    setValidationError('');
    setIsOtherAsset(true);
    onUpdateDraft({
      asset_id: null,
      source_kode_satker: selectedSatkerCode || null,
      source_satker: selectedSatkerName || null,
      jenis_barang: draft.jenis_barang || 'Lainnya',
    });
  }

  function handleKategoriKasusChange(val: string) {
    const mappedIssueType =
      val === 'Perkara Hukum'
        ? 'Perkara Hukum'
        : val === 'Sengketa'
          ? 'Sengketa Tanah'
          : val === 'Administrasi'
            ? 'Administrasi'
            : draft.issue_type || 'Administrasi';
    onUpdateDraft({
      kategori_kasus: val || null,
      issue_type: mappedIssueType,
    });
  }

  function handleStageChange(nextStatus: string) {
    const stage = getIssueStageInfo(nextStatus);
    onUpdateDraft({
      status: nextStatus,
      bobot_penyelesaian: stage.weight,
      progres_penyelesaian: stage.cumulativePct,
    });
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasSelectedSatker) {
      setValidationError('Kode Satker - Nama Satker wajib dipilih terlebih dahulu.');
      return;
    }
    if (!isOtherAsset && (draft.asset_id === null || draft.asset_id <= 0)) {
      setValidationError('Silakan pilih Aset terkait atau pilih opsi "Lainnya".');
      return;
    }
    setValidationError('');
    onSave(event);
  }

  const currentStage = getIssueStageInfo(draft.status);
  const resolvedJenisSatker = hasSelectedSatker
    ? draft.jenis_satker || (selectedSatkerName ? classifySatkerType(selectedSatkerName) : '')
    : '';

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
            {isEditMode ? 'Edit Permasalahan Aset BMN' : 'Tambah Permasalahan Aset BMN Baru'}
          </h3>
          <p className="mt-0.5 text-xs text-secondary">
            Pilih Kode Satker - Nama Satker, hubungkan dengan Aset (atau Lainnya), lalu lengkapi seluruh rincian permasalahan BMN.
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

      {validationError && (
        <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {validationError}
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-6">
        {/* SECTION 1: IDENTITAS SATKER & ASET */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-4">
          <div className="border-b border-slate-200/70 pb-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              1. Identitas Satker &amp; Barang / Aset
            </h4>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="grid gap-1.5 text-xs font-medium text-foreground md:col-span-2">
              <SatkerAutocompleteInput
                label="Kode Satker - Nama Satker (Satker/Instansi)"
                value={satkerDisplayValue}
                onChange={handleSatkerChange}
                placeholder="Pilih Kode Satker - Nama Satker..."
                required
              />
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground self-start">
              <span>
                Jenis Satker <span className="text-[10px] font-normal text-secondary">(Otomatis / Read-Only)</span>
              </span>
              <input
                type="text"
                readOnly
                value={resolvedJenisSatker}
                placeholder="Otomatis terisi saat Satker dipilih"
                className="rounded-2xl border border-slate-200 bg-slate-100/90 px-3.5 py-2.5 text-xs font-bold text-slate-700 placeholder:font-normal placeholder:text-slate-400 outline-none cursor-default"
              />
            </label>
          </div>

          {/* Conditional Asset Selector */}
          {hasSelectedSatker ? (
            <div className="grid gap-1.5 text-xs font-medium text-foreground">
              <span className="block text-xs font-bold text-[#080C1A]">
                Pilih Aset <span className="text-[#ED6B60]">*</span>{' '}
                <span className="text-[11px] font-medium text-secondary">
                  ({satkerAssets.length} aset pada Satker ini, atau pilih Lainnya jika tidak terhubung ke aset)
                </span>
              </span>
              <AssetAutocompleteInput
                assets={satkerAssets}
                selectedAssetId={draft.asset_id}
                onSelectAsset={handleSelectAsset}
                allowOther
                isOtherSelected={isOtherAsset}
                onSelectOther={handleSelectOther}
                placeholder="Cari aset Satker ini atau pilih Lainnya..."
              />
            </div>
          ) : (
            <div className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-500">
              <Info className="h-4 w-4 shrink-0 text-sky-600" />
              <span>
                Kolom <strong>Pilih Aset</strong> akan muncul setelah Anda memilih{' '}
                <strong>Kode Satker - Nama Satker</strong>.
              </span>
            </div>
          )}

          {/* Read-Only Asset Metadata Panel (or editable Barang fields when Lainnya) */}
          {showReadOnlyPanel && (
            <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-extrabold uppercase tracking-wider text-sky-900">
                  {isOtherAsset
                    ? 'Informasi Barang (Mode Lainnya / Non-Aset)'
                    : 'Informasi Aset Terpilih (Read-Only)'}
                </h5>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isOtherAsset
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : selectedAsset?.asset_type === 'land'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-sky-100 text-sky-800 border border-sky-200'
                  }`}
                >
                  Jenis: {isOtherAsset ? 'Lainnya (Non-Aset)' : getAssetTypeLabel(selectedAsset)}
                </span>
              </div>

              {isOtherAsset ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="grid gap-1 text-[11px] font-bold text-slate-600">
                    Jenis Barang
                    <input
                      type="text"
                      value={draft.jenis_barang ?? ''}
                      onChange={(e) => onUpdateDraft({ jenis_barang: e.target.value || null })}
                      placeholder="Contoh: Tanah / Bangunan / Peralatan / Lainnya"
                      className={inputCls}
                    />
                  </label>
                  <label className="grid gap-1 text-[11px] font-bold text-slate-600">
                    Nama Barang
                    <input
                      type="text"
                      value={draft.nama_barang ?? ''}
                      onChange={(e) => onUpdateDraft({ nama_barang: e.target.value || null })}
                      placeholder="Masukkan nama barang..."
                      className={inputCls}
                    />
                  </label>
                  <label className="grid gap-1 text-[11px] font-bold text-slate-600">
                    NUP
                    <input
                      type="text"
                      value={draft.nup ?? ''}
                      onChange={(e) => onUpdateDraft({ nup: e.target.value || null })}
                      placeholder="Contoh: 1"
                      className={`${inputCls} font-mono`}
                    />
                  </label>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="grid gap-1 text-[11px] font-bold text-slate-600">
                    Nama Barang
                    <input
                      type="text"
                      readOnly
                      value={selectedAsset?.nama_barang || selectedAsset?.merk || selectedAsset?.asset_name || '-'}
                      className={readOnlyCls}
                    />
                  </label>
                  <label className="grid gap-1 text-[11px] font-bold text-slate-600">
                    Kode Barang
                    <input
                      type="text"
                      readOnly
                      value={selectedAsset?.kode_barang || selectedAsset?.asset_code || '-'}
                      className={`${readOnlyCls} font-mono`}
                    />
                  </label>
                  <label className="grid gap-1 text-[11px] font-bold text-slate-600">
                    NUP
                    <input
                      type="text"
                      readOnly
                      value={
                        selectedAsset?.nup != null && String(selectedAsset.nup).trim()
                          ? String(selectedAsset.nup)
                          : '-'
                      }
                      className={`${readOnlyCls} font-mono`}
                    />
                  </label>
                  <label className="grid gap-1 text-[11px] font-bold text-slate-600">
                    Jenis Barang
                    <input
                      type="text"
                      readOnly
                      value={getAssetTypeLabel(selectedAsset)}
                      className={readOnlyCls}
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Qty/Luas, Satuan, Lokasi, Dokumen Kepemilikan */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Qty / Luas
              <input
                type="number"
                step="any"
                min="0"
                value={draft.qty_luas ?? ''}
                onChange={(e) =>
                  onUpdateDraft({
                    qty_luas: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Contoh: 1500"
                className={inputCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Satuan
              <input
                type="text"
                list="issue-satuan-options"
                value={draft.satuan ?? ''}
                onChange={(e) => onUpdateDraft({ satuan: e.target.value || null })}
                placeholder="Contoh: m2 / Unit / Ha"
                className={inputCls}
              />
              <datalist id="issue-satuan-options">
                {SATUAN_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Lokasi
              <input
                type="text"
                value={draft.lokasi ?? ''}
                onChange={(e) => onUpdateDraft({ lokasi: e.target.value || null })}
                placeholder="Alamat / lokasi barang..."
                className={inputCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Dokumen Kepemilikan
              <input
                type="text"
                value={draft.dokumen_kepemilikan ?? ''}
                onChange={(e) => onUpdateDraft({ dokumen_kepemilikan: e.target.value || null })}
                placeholder="Contoh: SHP No. 12 / BAST / Belum Bersertifikat"
                className={inputCls}
              />
            </label>
          </div>
        </div>

        {/* SECTION 2: KLASIFIKASI & RINCIAN PERMASALAHAN */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-4">
          <div className="border-b border-slate-200/70 pb-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              2. Klasifikasi &amp; Rincian Permasalahan
            </h4>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="grid gap-1.5 text-xs font-semibold text-foreground md:col-span-2">
              <span>
                Judul Permasalahan <span className="text-[#ED6B60]">*</span>
              </span>
              <input
                type="text"
                value={draft.issue_title}
                onChange={(e) => onUpdateDraft({ issue_title: e.target.value })}
                required
                placeholder="Ringkasan singkat judul permasalahan..."
                className={inputCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Prioritas
              <select
                value={normalizedPriority}
                onChange={(e) => onUpdateDraft({ priority: e.target.value })}
                className={inputCls}
              >
                {priorityList.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Tanggal Temuan
              <input
                type="date"
                value={formatDateForInput(draft.found_date)}
                onChange={(e) => onUpdateDraft({ found_date: e.target.value || null })}
                className={inputCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Kategori Kasus
              <select
                value={draft.kategori_kasus ?? ''}
                onChange={(e) => handleKategoriKasusChange(e.target.value)}
                className={inputCls}
              >
                <option value="">-- Pilih Kategori Kasus --</option>
                {KATEGORI_KASUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Jenis Pengelolaan
              <input
                type="text"
                list="issue-jenis-pengelolaan-options"
                value={draft.jenis_pengelolaan ?? ''}
                onChange={(e) => onUpdateDraft({ jenis_pengelolaan: e.target.value || null })}
                placeholder="Contoh: Pengamanan Hukum / PSP"
                className={inputCls}
              />
              <datalist id="issue-jenis-pengelolaan-options">
                {JENIS_PENGELOLAAN_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Kategori 1
              <input
                type="text"
                list="issue-kategori-1-options"
                value={draft.kategori_1 ?? ''}
                onChange={(e) => onUpdateDraft({ kategori_1: e.target.value || null })}
                placeholder="Contoh: Pengamanan dan Pemeliharaan"
                className={inputCls}
              />
              <datalist id="issue-kategori-1-options">
                {KATEGORI_1_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Kategori 2
              <select
                value={draft.kategori_2 ?? ''}
                onChange={(e) => onUpdateDraft({ kategori_2: e.target.value || null })}
                className={inputCls}
              >
                <option value="">-- Pilih Kategori 2 --</option>
                {KATEGORI_2_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-1.5 text-xs font-medium text-foreground">
            <label htmlFor="uraian-temuan" className="flex items-center justify-between font-semibold">
              <span>Permasalahan / Uraian Temuan</span>
              <span className="text-secondary font-normal text-[11px]">
                (Deskripsi detail permasalahan BMN)
              </span>
            </label>
            <textarea
              id="uraian-temuan"
              rows={3}
              value={draft.description ?? ''}
              onChange={(e) => onUpdateDraft({ description: e.target.value })}
              placeholder="Tuliskan uraian permasalahan BMN secara lengkap..."
              className={textareaCls}
            />
          </div>
        </div>

        {/* SECTION 3: TINDAK LANJUT, TIMELINE & AKTIVITAS RAPAT */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-4">
          <div className="border-b border-slate-200/70 pb-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              3. Tindak Lanjut, Timeline, &amp; Aktivitas Rapat
            </h4>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Tindak Lanjut Sebelumnya
              <textarea
                rows={2}
                value={draft.tindak_lanjut_sebelumnya ?? ''}
                onChange={(e) => onUpdateDraft({ tindak_lanjut_sebelumnya: e.target.value || null })}
                placeholder="Uraikan tindak lanjut yang telah dilakukan sebelumnya..."
                className={textareaCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Tindak Lanjut Kemdiktisaintek
              <textarea
                rows={2}
                value={draft.tindak_lanjut_kemdiktisaintek ?? ''}
                onChange={(e) => onUpdateDraft({ tindak_lanjut_kemdiktisaintek: e.target.value || null })}
                placeholder="Uraikan tindak lanjut dari pihak Kemdiktisaintek..."
                className={textareaCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Rencana Tindak Lanjut
              <textarea
                rows={2}
                value={draft.rencana_tindak_lanjut ?? ''}
                onChange={(e) => onUpdateDraft({ rencana_tindak_lanjut: e.target.value || null })}
                placeholder="Tuliskan rencana tindak lanjut penyelesaian..."
                className={textareaCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Aktivitas Rapat
              <textarea
                rows={2}
                value={draft.aktivitas_rapat ?? ''}
                onChange={(e) => onUpdateDraft({ aktivitas_rapat: e.target.value || null })}
                placeholder="Catatan rapat koordinasi / pembahasan..."
                className={textareaCls}
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Timeline
              <input
                type="text"
                value={draft.timeline ?? ''}
                onChange={(e) => onUpdateDraft({ timeline: e.target.value || null })}
                placeholder="Contoh: Triwulan III 2026 / Kamis, 6 Agustus 2026"
                className={inputCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Periode
              <input
                type="text"
                list="issue-periode-options"
                value={draft.periode ?? ''}
                onChange={(e) => onUpdateDraft({ periode: e.target.value || null })}
                placeholder="Contoh: SMT I / SMT II / 2026"
                className={inputCls}
              />
              <datalist id="issue-periode-options">
                {PERIODE_SUGGESTIONS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </label>
          </div>
        </div>

        {/* SECTION 4: PENANGGUNG JAWAB, STATUS, & PROGRES PENYELESAIAN */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-4">
          <div className="border-b border-slate-200/70 pb-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              4. Penanggung Jawab, Status, &amp; Penyelesaian
            </h4>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Unit Penanggung Jawab
              <input
                type="text"
                list="issue-unit-pj-options"
                value={draft.unit_penanggung_jawab ?? ''}
                onChange={(e) => onUpdateDraft({ unit_penanggung_jawab: e.target.value || null })}
                placeholder="Contoh: Biro Hukum / Biro Keuangan dan BMN"
                className={inputCls}
              />
              <datalist id="issue-unit-pj-options">
                {UNIT_PJ_SUGGESTIONS.map((u) => (
                  <option key={u} value={u} />
                ))}
              </datalist>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              PIC New (PIC Satker)
              <input
                type="text"
                value={draft.pic_satker ?? ''}
                onChange={(e) => onUpdateDraft({ pic_satker: e.target.value || null })}
                placeholder="Nama PIC Satker / PIC New..."
                className={inputCls}
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              PIC Tim Biro Keuangan dan BMN
              <input
                type="text"
                value={draft.pic_biro_bmn ?? ''}
                onChange={(e) => onUpdateDraft({ pic_biro_bmn: e.target.value || null })}
                placeholder="Nama PIC Tim Biro Keuangan dan BMN..."
                className={inputCls}
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-foreground">
              Status / Tahap Penanganan
              <select
                value={currentStage.key}
                onChange={(e) => handleStageChange(e.target.value)}
                className={inputCls}
              >
                {ISSUE_STAGE_OPTIONS.map((stg) => (
                  <option key={stg.key} value={stg.key}>
                    {stg.displayLabel}
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-medium text-secondary leading-snug">
                {currentStage.fullTitle} (Bobot {currentStage.weight}% • Akumulatif {currentStage.cumulativePct}%)
              </span>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-foreground self-start">
              Indikator Penyelesaian
              <input
                type="text"
                list="issue-indikator-options"
                value={draft.indikator_penyelesaian ?? ''}
                onChange={(e) => onUpdateDraft({ indikator_penyelesaian: e.target.value || null })}
                placeholder="Contoh: Lv 1 - Sukar / Lv 2 - Proses / Selesai"
                className={inputCls}
              />
              <datalist id="issue-indikator-options">
                {INDIKATOR_SUGGESTIONS.map((ind) => (
                  <option key={ind} value={ind} />
                ))}
              </datalist>
            </label>
          </div>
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
