'use client';

import { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  FileCheck,
  FileSpreadsheet,
  FileText,
  UploadCloud,
  X,
} from 'lucide-react';
import { SatkerAutocompleteInput } from '@/components/satker-autocomplete-input';

type BmnDisposalFormModalProps = {
  isOperator: boolean;
  kodeSatker?: string | null;
  universityName?: string | null;
  onClose: () => void;
  onSuccess: () => void;
};

export function BmnDisposalFormModal({
  isOperator,
  kodeSatker,
  universityName,
  onClose,
  onSuccess,
}: BmnDisposalFormModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form Fields
  const [formSatker, setFormSatker] = useState(
    isOperator ? `${kodeSatker || ''} - ${universityName || ''}` : ''
  );
  const [formKodeSatker, setFormKodeSatker] = useState(kodeSatker || '');
  const [formNamaSatker, setFormNamaSatker] = useState(universityName || '');
  const [noSurat, setNoSurat] = useState('');
  const [tglSurat, setTglSurat] = useState('');
  const [catatan, setCatatan] = useState('');
  const [jumlahBarang, setJumlahBarang] = useState('');
  const [jenisBarang, setJenisBarang] = useState('');
  const [nilaiPerolehan, setNilaiPerolehan] = useState('');

  // Form File State
  const [fileSurat, setFileSurat] = useState<File | null>(null);
  const [fileSptjm, setFileSptjm] = useState<File | null>(null);
  const [fileLampiran, setFileLampiran] = useState<File | null>(null);
  const [fileSkTim, setFileSkTim] = useState<File | null>(null);
  const [fileBaPenelitian, setFileBaPenelitian] = useState<File | null>(null);

  const handleLiveAutoParseLampiran = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) return;
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });

      if (Array.isArray(rows) && rows.length > 0) {
        const sampleRow = rows.find((r) => Object.keys(r).length > 0) || rows[0];
        const allKeys = Object.keys(sampleRow);

        const targetNilaiKey =
          allKeys.find((k) => {
            const lk = k.toLowerCase().trim();
            return (
              lk === 'nilai perolehan' ||
              lk === 'nilai perolehan (rp)' ||
              lk === 'total nilai perolehan' ||
              lk === 'nilai_perolehan'
            );
          }) ||
          allKeys.find((k) => k.toLowerCase().includes('nilai perolehan')) ||
          allKeys.find(
            (k) => k.toLowerCase().includes('perolehan') && !k.toLowerCase().includes('tahun')
          );

        const targetJenisKey =
          allKeys.find((k) => {
            const lk = k.toLowerCase().trim();
            return lk === 'jenis bmn' || lk === 'jenis barang' || lk === 'kategori bmn';
          }) ||
          allKeys.find(
            (k) =>
              (k.toLowerCase().includes('jenis') || k.toLowerCase().includes('kategori')) &&
              !k.toLowerCase().includes('nama')
          );

        let totalNilai = 0;
        let itemCount = 0;
        let grandTotalFromRow = 0;
        const jenisSet = new Set<string>();

        rows.forEach((r) => {
          const rowValuesStr = Object.values(r).join(' ').toLowerCase().trim();

          const isTotalRow =
            rowValuesStr.includes('total') ||
            rowValuesStr.includes('jumlah') ||
            rowValuesStr.includes('subtotal') ||
            rowValuesStr.includes('rekapitulasi');

          if (isTotalRow) {
            if (targetNilaiKey && r[targetNilaiKey]) {
              const val = parseFloat(String(r[targetNilaiKey]).replace(/[^0-9.-]+/g, ''));
              if (!Number.isNaN(val) && val > 0) grandTotalFromRow = val;
            }
            return;
          }

          itemCount++;

          if (targetNilaiKey && r[targetNilaiKey]) {
            const val = parseFloat(String(r[targetNilaiKey]).replace(/[^0-9.-]+/g, ''));
            if (!Number.isNaN(val) && val > 0) totalNilai += val;
          }

          if (targetJenisKey && r[targetJenisKey]) {
            const valStr = String(r[targetJenisKey]).trim();
            if (valStr) jenisSet.add(valStr);
          }
        });

        const finalNilai = totalNilai > 0 ? totalNilai : grandTotalFromRow;

        setJumlahBarang(String(itemCount));
        if (finalNilai > 0) setNilaiPerolehan(String(finalNilai));
        if (jenisSet.size > 0) {
          setJenisBarang(Array.from(jenisSet).slice(0, 3).join(', '));
        } else if (!jenisBarang) {
          setJenisBarang('Peralatan & Mesin');
        }
      }
    } catch (err) {
      console.warn('Auto-parse lampiran via client error:', err);
    }
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!noSurat.trim()) {
      setErrorMsg('Nomor Surat Permohonan wajib diisi.');
      return;
    }

    const finalKodeSatker =
      formKodeSatker ||
      formSatker.match(/^(\d{6})/)?.[1] ||
      (isOperator ? kodeSatker : '');
    const finalNamaSatker =
      formNamaSatker ||
      formSatker.replace(/^(\d{6})\s*-\s*/, '').trim() ||
      (isOperator ? universityName : '');

    if (!finalKodeSatker || !finalNamaSatker) {
      setErrorMsg('Satuan Kerja / Perguruan Tinggi wajib dipilih terlebih dahulu.');
      return;
    }

    if (!fileSurat || !fileSptjm || !fileLampiran || !fileSkTim || !fileBaPenelitian) {
      setErrorMsg('Semua 5 berkas dokumen usulan eliminasi BMN wajib diunggah.');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('no_surat_permohonan', noSurat.trim());
      if (tglSurat.trim()) formData.append('tgl_surat_permohonan', tglSurat.trim());
      formData.append('kode_satker', finalKodeSatker);
      formData.append('nama_satker', finalNamaSatker);
      if (catatan.trim()) formData.append('catatan', catatan.trim());
      if (jumlahBarang) formData.append('jumlah_barang', jumlahBarang);
      if (jenisBarang) formData.append('jenis_barang', jenisBarang.trim());
      if (nilaiPerolehan) formData.append('nilai_perolehan', nilaiPerolehan);

      formData.append('surat_permohonan', fileSurat);
      formData.append('sptjm', fileSptjm);
      formData.append('lampiran', fileLampiran);
      formData.append('sk_tim', fileSkTim);
      formData.append('ba_penelitian', fileBaPenelitian);

      const res = await fetch('/api/disposals', {
        method: 'POST',
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Gagal mengajukan usulan eliminasi.');
      }

      setSuccessMsg('Usulan Eliminasi BMN berhasil diajukan!');
      onSuccess();
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengajukan usulan.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="overflow-hidden rounded-card border border-border bg-white p-6 shadow-sm"
      id="disposal-form"
    >
      <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            ← Kembali ke Daftar Usulan Eliminasi
          </button>
          <h3 className="text-xl font-bold text-foreground">Tambah Usulan Eliminasi BMN</h3>
          <p className="mt-0.5 text-xs text-secondary">
            Lengkapi surat permohonan, dokumen SPTJM, lampiran rekap BMN, SK tim, dan BA penelitian.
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

      {successMsg ? (
        <div className="py-8 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-light text-success-dark">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h4 className="text-base font-bold text-foreground">{successMsg}</h4>
          <p className="text-xs text-secondary">
            Usulan eliminasi BMN telah berhasil tercatat di sistem.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {errorMsg && (
            <div className="rounded-2xl bg-error-light p-4 text-xs font-bold text-error-dark border border-error-light">
              {errorMsg}
            </div>
          )}

          {/* Grid Satker, No Surat & Tgl Surat */}
          <div className="grid gap-4 md:grid-cols-3">
            {!isOperator ? (
              <div className="grid gap-1.5 text-xs font-medium text-foreground">
                <SatkerAutocompleteInput
                  label="Satuan Kerja / Perguruan Tinggi (Satker)"
                  placeholder="Admin Wajib memilih Satker Pengaju (contoh: 693441 - UNIVERSITAS ANDALAS)..."
                  value={formSatker}
                  onChange={(val, selected) => {
                    setFormSatker(val);
                    if (selected) {
                      setFormKodeSatker(selected.kode_satker);
                      setFormNamaSatker(selected.nama_satker);
                    }
                  }}
                  required
                />
              </div>
            ) : (
              <label className="grid gap-1.5 text-xs font-medium text-foreground">
                Satuan Kerja / Perguruan Tinggi
                <input
                  type="text"
                  disabled
                  value={`[${kodeSatker || ''}] ${universityName || ''}`}
                  className="rounded-2xl border border-border bg-gray-50 px-4 py-2.5 text-xs font-medium text-foreground"
                />
              </label>
            )}

            <label className="grid gap-1.5 text-xs font-medium text-foreground">
              Nomor Surat Permohonan <span className="text-error">*</span>
              <input
                type="text"
                required
                value={noSurat}
                onChange={(e) => setNoSurat(e.target.value)}
                placeholder="Contoh: 1234/UN.16/PL/2026"
                className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-medium text-foreground">
              Tgl. Surat Permohonan
              <input
                type="date"
                value={tglSurat}
                onChange={(e) => setTglSurat(e.target.value)}
                className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
              />
            </label>
          </div>

          {/* 5 Required File Upload Cards */}
          <div className="space-y-3">
            <h5 className="font-bold text-foreground text-xs uppercase tracking-wider">
              Upload 5 Dokumen Persyaratan Eliminasi BMN:
            </h5>

            {/* 1. Surat Permohonan */}
            <div className="rounded-2xl border border-border bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-foreground text-sm">
                      1. Surat Permohonan (.pdf) <span className="text-error">*</span>
                    </h5>
                    <p className="mt-0.5 text-xs text-secondary">
                      File PDF resmi permohonan eliminasi dari Perguruan Tinggi.
                    </p>
                    {fileSurat && (
                      <p className="mt-1 text-xs font-semibold text-primary">{fileSurat.name}</p>
                    )}
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-button bg-info-light px-4 py-2 text-xs font-semibold text-primary hover:bg-info-light/80 transition shrink-0">
                  <UploadCloud className="h-4 w-4" />
                  Pilih PDF
                  <input
                    type="file"
                    required
                    accept=".pdf,application/pdf"
                    onChange={(e) => setFileSurat(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* 2. Surat Pernyataan Tanggung Jawab / SPTJM */}
            <div className="rounded-2xl border border-border bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
                    <FileCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-foreground text-sm">
                      2. Surat Pernyataan Tanggung Jawab / SPTJM (.pdf) <span className="text-error">*</span>
                    </h5>
                    <p className="mt-0.5 text-xs text-secondary">
                      Surat pertanggungjawaban mutlak kebenaran data BMN.
                    </p>
                    {fileSptjm && (
                      <p className="mt-1 text-xs font-semibold text-primary">{fileSptjm.name}</p>
                    )}
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-button bg-info-light px-4 py-2 text-xs font-semibold text-primary hover:bg-info-light/80 transition shrink-0">
                  <UploadCloud className="h-4 w-4" />
                  Pilih PDF
                  <input
                    type="file"
                    required
                    accept=".pdf,application/pdf"
                    onChange={(e) => setFileSptjm(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* 3. Dokumen Lampiran (.xlsx / .csv) */}
            <div className="rounded-2xl border border-success-light bg-success-light/30 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-success-light text-success-dark shrink-0">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-foreground text-sm">
                      3. Dokumen Lampiran Rincian BMN (.xlsx / .csv) <span className="text-error">*</span>
                    </h5>
                    <p className="mt-0.5 text-xs text-secondary">
                      Otomatis direkapitulasi sistem: Jumlah barang, jenis barang, & total nilai perolehan.
                    </p>
                    {fileLampiran && (
                      <p className="mt-1 text-xs font-semibold text-success-dark">
                        {fileLampiran.name}
                      </p>
                    )}
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-button bg-success-light px-4 py-2 text-xs font-semibold text-success-dark hover:bg-success-light/80 transition shrink-0">
                  <UploadCloud className="h-4 w-4" />
                  Pilih XLSX/CSV
                  <input
                    type="file"
                    required
                    accept=".xlsx,.xls,.csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setFileLampiran(file);
                      if (file) handleLiveAutoParseLampiran(file);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* 4. SK Pembentukan Tim Internal */}
            <div className="rounded-2xl border border-border bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-foreground text-sm">
                      4. SK Pembentukan Tim Internal (.pdf) <span className="text-error">*</span>
                    </h5>
                    <p className="mt-0.5 text-xs text-secondary">
                      Surat Keputusan penetapan tim penilai & penguji BMN.
                    </p>
                    {fileSkTim && (
                      <p className="mt-1 text-xs font-semibold text-primary">{fileSkTim.name}</p>
                    )}
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-button bg-info-light px-4 py-2 text-xs font-semibold text-primary hover:bg-info-light/80 transition shrink-0">
                  <UploadCloud className="h-4 w-4" />
                  Pilih PDF
                  <input
                    type="file"
                    required
                    accept=".pdf,application/pdf"
                    onChange={(e) => setFileSkTim(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* 5. Berita Acara Penelitian & Pemeriksaan BMN */}
            <div className="rounded-2xl border border-border bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-foreground text-sm">
                      5. Berita Acara Penelitian & Pemeriksaan BMN (.pdf) <span className="text-error">*</span>
                    </h5>
                    <p className="mt-0.5 text-xs text-secondary">
                      Berita acara hasil verifikasi fisik dan kelayakan barang.
                    </p>
                    {fileBaPenelitian && (
                      <p className="mt-1 text-xs font-semibold text-primary">
                        {fileBaPenelitian.name}
                      </p>
                    )}
                  </div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-button bg-info-light px-4 py-2 text-xs font-semibold text-primary hover:bg-info-light/80 transition shrink-0">
                  <UploadCloud className="h-4 w-4" />
                  Pilih PDF
                  <input
                    type="file"
                    required
                    accept=".pdf,application/pdf"
                    onChange={(e) => setFileBaPenelitian(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Manual Rekapitulasi Override Fields */}
          <div className="rounded-2xl border border-border bg-gray-50/70 p-4">
            <h5 className="font-bold text-foreground text-xs uppercase tracking-wider mb-3">
              Hasil Rekapitulasi Manual / Override:
            </h5>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="grid gap-1.5 text-xs font-medium text-foreground">
                Jumlah Barang (Unit)
                <input
                  type="number"
                  value={jumlahBarang}
                  onChange={(e) => setJumlahBarang(e.target.value)}
                  placeholder="Otomatis / Isi Manual"
                  className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium text-foreground">
                Jenis BMN
                <input
                  type="text"
                  list="bmn-disposal-categories"
                  value={jenisBarang}
                  onChange={(e) => setJenisBarang(e.target.value)}
                  placeholder="Contoh: Peralatan & Mesin, Gedung & Bangunan..."
                  className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
                />
                <datalist id="bmn-disposal-categories">
                  <option value="Peralatan & Mesin" />
                  <option value="Alat Angkutan Bermotor" />
                  <option value="Mesin Khusus TIK" />
                  <option value="Mesin Peralatan Non TIK" />
                  <option value="Gedung & Bangunan" />
                  <option value="Tanah" />
                  <option value="Jalan, Irigasi & Jaringan" />
                  <option value="Aset Tetap Lainnya / KETUPI" />
                </datalist>
              </label>
              <label className="grid gap-1.5 text-xs font-medium text-foreground">
                Nilai Perolehan (Rp)
                <input
                  type="number"
                  value={nilaiPerolehan}
                  onChange={(e) => setNilaiPerolehan(e.target.value)}
                  placeholder="Contoh: 150000000"
                  className="rounded-2xl border border-border bg-white px-4 py-2.5 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
                />
              </label>
            </div>
          </div>

          <label className="grid gap-1.5 text-xs font-medium text-foreground">
            Catatan / Alasan Eliminasi
            <textarea
              rows={3}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Tuliskan keterangan tambahan atau pertimbangan eliminasi BMN..."
              className="rounded-2xl border border-border bg-white p-3 text-xs font-medium text-foreground outline-none focus:border-primary transition-all"
            />
          </label>

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-button border border-border bg-white px-5 py-2.5 text-xs font-semibold text-secondary hover:bg-muted transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-button bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-primary/20 hover:bg-primary-hover transition disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? 'Mengirim Usulan...' : 'Kirim Usulan Eliminasi'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

