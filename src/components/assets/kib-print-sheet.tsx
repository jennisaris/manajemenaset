'use client';

import { ArrowLeft, Printer } from 'lucide-react';
import type { AssetKibRecord } from '@/lib/server/repositories/asset-repository';
import { handleAssetImageError } from '@/lib/default-image';

type KibPrintSheetProps = {
  asset: AssetKibRecord;
  printedDate: string;
  printerName: string;
  printerNip: string;
  qrDataUrl: string;
};

function readRawString(raw: Record<string, unknown> | null, keys: string[]): string {
  if (!raw) return '';
  for (const key of keys) {
    const val = raw[key];
    if (val !== null && val !== undefined && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
}

function readRawNumber(raw: Record<string, unknown> | null, keys: string[]): number | null {
  const str = readRawString(raw, keys);
  if (!str) return null;
  const cleaned = str.replace(/[^\d.-]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function formatRupiahKib(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Rp. 0';
  return `Rp. ${Math.round(value).toLocaleString('id-ID')}`;
}

function formatAreaM2(value: number | null | undefined): string {
  const num = value === null || value === undefined || !Number.isFinite(value) ? 0 : value;
  const formatted = Number.isInteger(num)
    ? String(num)
    : num.toLocaleString('id-ID', { maximumFractionDigits: 2 });
  return `${formatted} m2`;
}

function formatDateKib(raw: string | null | undefined): string {
  if (!raw) return '-';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '31/12/9999' || trimmed === '9999-12-31') return '-';
  // Convert DD/MM/YYYY -> YYYY-MM-DD to match official SIMAN KIB display
  const slashMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (slashMatch) {
    return `${slashMatch[3]}-${slashMatch[2]}-${slashMatch[1]}`;
  }
  return trimmed;
}

export function KibPrintSheet({
  asset,
  printedDate,
  printerName,
  printerNip,
  qrDataUrl,
}: KibPrintSheetProps) {
  const raw = asset.raw_payload;
  const isLand = asset.asset_type === 'land';

  const uapb = asset.nama_kl || readRawString(raw, ['Nama K/L', 'UAPB']) || 'Kementerian Pendidikan Tinggi, Sains, dan Teknologi';
  const uappbE1 = asset.nama_e1 || readRawString(raw, ['Nama E1', 'UAPPB-E1']) || 'Sekretariat Jenderal';
  const uappbW = asset.nama_korwil || asset.uraian_kanwil_djkn || readRawString(raw, ['Nama Korwil', 'UAPPB-W']) || 'Kantor Pusat - Sekjen';

  const headerCode = asset.kode_barang
    ? `${asset.kode_barang}${asset.nup ? `.${asset.nup}` : ''}`
    : asset.asset_code;

  const jenisTitle = isLand ? 'TANAH' : 'GEDUNG DAN BANGUNAN';
  const bidang = isLand ? 'TANAH' : 'GEDUNG DAN BANGUNAN';
  const kelompok = readRawString(raw, ['Kelompok']) || (isLand ? 'TANAH PERSIL' : (asset.jenis_bmn || 'BANGUNAN GEDUNG'));
  const subKelompok = readRawString(raw, ['Sub Kelompok']) || (isLand ? 'TANAH UNTUK BANGUNAN TEMPAT KERJA' : (asset.nama_barang || asset.asset_name || '-'));
  const subSubKelompok = readRawString(raw, ['Sub-Sub Kelompok']) || asset.nama_barang || asset.merk || asset.asset_name || '-';

  const kodeUakpb = asset.kode_satker || '-';
  const namaUakpb = asset.nama_satker || asset.campus_name || '-';

  const luasTanahSeluruhnya = asset.luas_tanah_seluruhnya ?? 0;
  const luasTanahBangunan = asset.luas_tanah_untuk_bangunan ?? 0;
  const luasTanahSarana = asset.luas_tanah_untuk_sarana_lingkungan ?? 0;
  const luasTanahKosong = asset.luas_lahan_kosong ?? 0;
  const luasBangunan = asset.luas_bangunan ?? 0;
  const luasTapak = asset.luas_tapak_bangunan ?? 0;

  const batasUtara = readRawString(raw, ['Batas Utara', 'Utara']);
  const batasTimur = readRawString(raw, ['Batas Timur', 'Timur']);
  const batasBarat = readRawString(raw, ['Batas Barat', 'Barat']);
  const batasSelatan = readRawString(raw, ['Batas Selatan', 'Selatan']);

  const dokNomor = asset.no_sertifikat || asset.no_dokumen || readRawString(raw, ['No Sertifikat', 'No Dokumen']) || '-';
  const dokTanggal = formatDateKib(readRawString(raw, ['Tanggal Dokumen', 'Tanggal Sertifikat']) || asset.tgl_buku_pertama);
  const dokPenerbit = readRawString(raw, ['Penerbit']) || asset.jenis_sertipikat || asset.jenis_dokumen || '';

  const hargaSeluruhnya = asset.nilai_perolehan ?? asset.nilai_perolehan_pertama ?? 0;
  const luasBasis = isLand
    ? luasTanahSeluruhnya
    : (luasBangunan > 0 ? luasBangunan : luasTanahSeluruhnya);
  const hargaPerM2 = luasBasis > 0 && hargaSeluruhnya > 0 ? Math.round(hargaSeluruhnya / luasBasis) : 0;

  const caraPerolehan = readRawString(raw, ['Cara Perolehan']);
  const dari = readRawString(raw, ['Dari', 'Asal Perolehan']) || (asset.kode_register ? 'Perolehan Migrasi SIMAK' : '-');
  const tglPerolehan = formatDateKib(asset.tgl_perolehan);
  const dasarHarga = readRawString(raw, ['Dasar Harga']) || 'Perolehan';
  const sumberDana = readRawString(raw, ['Sumber Dana']) || 'APBN';
  const noPsp = asset.no_psp || '';
  const tglPsp = formatDateKib(asset.tgl_psp);

  const nilaiBuku = asset.nilai_buku ?? hargaSeluruhnya;
  const nilaiWajar = readRawNumber(raw, ['Nilai Wajar']) ?? 0;
  const tglPenilaian = formatDateKib(readRawString(raw, ['Tanggal Penilaian']));
  const njop = readRawNumber(raw, ['NJOP']);
  const tahunNjop = readRawString(raw, ['Tahun NJOP', 'Tahun']) || '-';

  const statusPenggunaan = asset.status_penggunaan || asset.status_bmn || 'Digunakan sendiri untuk operasional';
  const digunakanOleh = [asset.pengguna, asset.nama_pengguna, asset.penghuni]
    .map((v) => v?.trim())
    .filter((v) => v && v !== '-')
    .join(' / ');

  const statusHukum = asset.active_issues.length === 0
    ? 'Tidak Ada Sengketa'
    : `Terdapat ${asset.active_issues.length} Permasalahan Aktif (${asset.active_issues[0].issue_title})`;

  const catatanParts = [
    asset.description?.trim(),
    asset.status_sertifikasi ? `Status Sertifikasi: ${asset.status_sertifikasi}` : null,
    asset.kondisi || asset.condition_status ? `Kondisi: ${asset.kondisi || asset.condition_status}` : null,
    asset.uraian_kpknl ? `KPKNL: ${asset.uraian_kpknl}` : null,
  ].filter(Boolean);
  const catatanLainnya = catatanParts.join(' • ') || '-';

  const photoSlots = [0, 1, 2, 3].map((idx) => asset.photos[idx] ?? null);

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-3 print:bg-white print:p-0">
      <style>{`
        @page {
          size: A4 portrait;
          margin: 8mm;
        }
        @media print {
          html, body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      {/* Action Toolbar (Hidden when printing) */}
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                window.close();
                window.history.back();
              } else {
                window.location.href = '/';
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali
          </button>
          <div>
            <p className="text-xs font-extrabold text-slate-900">Pratinjau Cetak KIB — {headerCode}</p>
            <p className="text-[11px] font-medium text-slate-500">
              {namaUakpb} • Format A4 Portrait
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-[#165DFF] px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-[#165DFF]/25 hover:bg-blue-700 transition cursor-pointer"
        >
          <Printer className="h-4 w-4" /> Cetak / Simpan PDF
        </button>
      </div>

      {/* Printable A4 Sheet */}
      <article className="mx-auto w-full max-w-[210mm] bg-white p-6 sm:p-8 text-[11px] leading-[1.35] text-black shadow-lg print:max-w-none print:p-0 print:shadow-none font-sans">
        {/* Top Organization Header */}
        <div className="flex items-start justify-between gap-4">
          <table className="border-collapse text-[11px]">
            <tbody>
              <tr>
                <td className="pr-2 font-normal whitespace-nowrap align-top">UAPB</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{uapb}</td>
              </tr>
              <tr>
                <td className="pr-2 font-normal whitespace-nowrap align-top">UAPPB-E1</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{uappbE1}</td>
              </tr>
              <tr>
                <td className="pr-2 font-normal whitespace-nowrap align-top">UAPPB-W</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{uappbW}</td>
              </tr>
            </tbody>
          </table>
          <div className="text-right font-mono text-[11px] font-semibold whitespace-nowrap">
            {headerCode}
          </div>
        </div>

        {/* Centered Title & Classification */}
        <div className="mt-3 text-center">
          <h1 className="text-[13px] font-bold tracking-wide uppercase">KARTU IDENTITAS BARANG</h1>
          <h2 className="text-[12px] font-bold tracking-wide uppercase">{jenisTitle}</h2>
        </div>

        <div className="mt-1.5 flex justify-center">
          <table className="border-collapse text-[11px]">
            <tbody>
              <tr>
                <td className="pr-4 font-bold whitespace-nowrap align-top">BIDANG</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{bidang}</td>
              </tr>
              <tr>
                <td className="pr-4 font-bold whitespace-nowrap align-top">KELOMPOK</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{kelompok}</td>
              </tr>
              <tr>
                <td className="pr-4 font-bold whitespace-nowrap align-top">SUB KELOMPOK</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{subKelompok}</td>
              </tr>
              <tr>
                <td className="pr-4 font-bold whitespace-nowrap align-top">SUB-SUB KELOMPOK</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{subSubKelompok}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* UAKPB Row */}
        <div className="mt-3 mb-1.5">
          <table className="border-collapse text-[11px]">
            <tbody>
              <tr>
                <td className="pr-3 whitespace-nowrap align-top">KODE UAKPB</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{kodeUakpb}</td>
              </tr>
              <tr>
                <td className="pr-3 whitespace-nowrap align-top">NAMA UAKPB</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{namaUakpb}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Main KIB Bordered Box */}
        <div className="border border-black">
          {/* Two-Column Body */}
          <div className="grid grid-cols-2">
            {/* LEFT COLUMN: I. UNIT BARANG & II. UNIT PEMAKAI */}
            <div className="border-r border-black flex flex-col justify-between">
              <div>
                <div className="border-b border-black py-0.5 text-center font-bold">
                  I. UNIT BARANG
                </div>
                <div className="p-2">
                  <table className="w-full border-collapse text-[10.5px]">
                    <tbody>
                      <tr>
                        <td className="w-4 align-top">1.</td>
                        <td className="align-top pr-1">Luas tanah seluruhnya</td>
                        <td className="w-2 align-top">:</td>
                        <td className="align-top text-right whitespace-nowrap">{formatAreaM2(luasTanahSeluruhnya)}</td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top pr-1">Luas tanah untuk bangunan</td>
                        <td className="align-top">:</td>
                        <td className="align-top text-right whitespace-nowrap">{formatAreaM2(luasTanahBangunan)}</td>
                      </tr>
                      <tr>
                        <td className="align-top">3.</td>
                        <td className="align-top pr-1">
                          Luas tanah untuk sarana lingkungan
                          <div className="text-[10px]">(jalan, taman, dan lain-lain)</div>
                        </td>
                        <td className="align-top">:</td>
                        <td className="align-top text-right whitespace-nowrap">{formatAreaM2(luasTanahSarana)}</td>
                      </tr>
                      <tr>
                        <td className="align-top">4.</td>
                        <td className="align-top pr-1">Luas tanah kosong</td>
                        <td className="align-top">:</td>
                        <td className="align-top text-right whitespace-nowrap">{formatAreaM2(luasTanahKosong)}</td>
                      </tr>
                      {!isLand && (
                        <>
                          <tr>
                            <td className="align-top" />
                            <td className="align-top pr-1">- Luas bangunan</td>
                            <td className="align-top">:</td>
                            <td className="align-top text-right whitespace-nowrap">{formatAreaM2(luasBangunan)}</td>
                          </tr>
                          <tr>
                            <td className="align-top" />
                            <td className="align-top pr-1">- Luas tapak bangunan</td>
                            <td className="align-top">:</td>
                            <td className="align-top text-right whitespace-nowrap">{formatAreaM2(luasTapak)}</td>
                          </tr>
                        </>
                      )}
                      <tr>
                        <td className="align-top pt-0.5">5.</td>
                        <td className="align-top pt-0.5" colSpan={3}>Lokasi</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Provinsi</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{asset.provinsi || '-'}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Kabupaten/Kota *)</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{asset.kab_kota || '-'}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Kecamatan</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{asset.kecamatan || '-'}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Kelurahan/Desa *)</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{asset.kelurahan_desa || '-'}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- RT/RW/RK</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{asset.rt_rw || '-'}</td>
                      </tr>
                      <tr>
                        <td className="align-top pt-0.5">6.</td>
                        <td className="align-top pt-0.5" colSpan={3}>Tanda-tanda Batas Tanah</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Utara</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{batasUtara}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Timur</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{batasTimur}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Barat</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{batasBarat}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Selatan</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{batasSelatan}</td>
                      </tr>
                      <tr>
                        <td className="align-top pt-0.5">7.</td>
                        <td className="align-top pt-0.5" colSpan={3}>Dokumen Kepemilikan</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Nomor</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-all">{dokNomor}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Tanggal</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{dokTanggal}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Penerbit</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{dokPenerbit}</td>
                      </tr>
                      <tr>
                        <td className="align-top pt-0.5">8.</td>
                        <td className="align-top pt-0.5">Status SBSN</td>
                        <td className="align-top pt-0.5">:</td>
                        <td className="align-top pt-0.5 break-words">{asset.status_sbsn || ''}</td>
                      </tr>
                      <tr>
                        <td className="align-top">9.</td>
                        <td className="align-top">{isLand ? 'Jumlah Bangunan' : 'Jumlah Lantai'}</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{asset.jumlah_lantai ?? 0}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* II. UNIT PEMAKAI */}
              <div>
                <div className="border-y border-black py-0.5 text-center font-bold">
                  II. UNIT PEMAKAI
                </div>
                <div className="p-2">
                  <table className="w-full border-collapse text-[10.5px]">
                    <tbody>
                      <tr>
                        <td className="w-4 align-top">1.</td>
                        <td className="w-24 align-top">Nama Unit</td>
                        <td className="w-2 align-top">:</td>
                        <td className="align-top break-words">{asset.faculty_or_unit || asset.nama_pengguna || ''}</td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top">Alamat</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{asset.alamat || asset.address || '-'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: III. PENGADAAN, IV. NILAI/HARGA, V. CATATAN PENGISI */}
            <div className="flex flex-col justify-between">
              {/* III. PENGADAAN */}
              <div>
                <div className="border-b border-black py-0.5 text-center font-bold">
                  III. PENGADAAN
                </div>
                <div className="p-2">
                  <table className="w-full border-collapse text-[10.5px]">
                    <tbody>
                      <tr>
                        <td className="w-4 align-top">1.</td>
                        <td className="w-32 align-top">Cara Perolehan</td>
                        <td className="w-2 align-top">:</td>
                        <td className="align-top break-words">{caraPerolehan}</td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top">Dari</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{dari}</td>
                      </tr>
                      <tr>
                        <td className="align-top">3.</td>
                        <td className="align-top">Tanggal Perolehan</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{tglPerolehan}</td>
                      </tr>
                      <tr>
                        <td className="align-top">4.</td>
                        <td className="align-top" colSpan={3}>Biaya Perolehan</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Harga per m2</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{formatRupiahKib(hargaPerM2)}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="pl-1 align-top">- Harga Seluruhnya</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{formatRupiahKib(hargaSeluruhnya)}</td>
                      </tr>
                      <tr>
                        <td className="align-top">5.</td>
                        <td className="align-top">Dasar Harga</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{dasarHarga}</td>
                      </tr>
                      <tr>
                        <td className="align-top">6.</td>
                        <td className="align-top">Sumber Dana</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{sumberDana}</td>
                      </tr>
                      <tr>
                        <td className="pt-2" />
                        <td className="pt-2 align-top">No.</td>
                        <td className="pt-2 align-top">:</td>
                        <td className="pt-2 align-top break-all">{noPsp}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="align-top">Tgl.</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{tglPsp}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* IV. NILAI/HARGA */}
              <div>
                <div className="border-y border-black py-0.5 text-center font-bold">
                  IV. NILAI/HARGA
                </div>
                <div className="p-2">
                  <table className="w-full border-collapse text-[10.5px]">
                    <tbody>
                      <tr>
                        <td className="w-4 align-top">1.</td>
                        <td className="w-32 align-top">Nilai Buku</td>
                        <td className="w-2 align-top">:</td>
                        <td className="align-top whitespace-nowrap">{formatRupiahKib(nilaiBuku)}</td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top">Nilai Wajar</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{formatRupiahKib(nilaiWajar)}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="align-top">Tanggal Penilaian</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{tglPenilaian}</td>
                      </tr>
                      <tr>
                        <td className="align-top">3.</td>
                        <td className="align-top">NJOP</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{njop !== null ? formatRupiahKib(njop) : '-'}</td>
                      </tr>
                      <tr>
                        <td />
                        <td className="align-top">Tahun</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{tahunNjop}</td>
                      </tr>
                      {!isLand && asset.nilai_penyusutan !== null && asset.nilai_penyusutan > 0 && (
                        <tr>
                          <td />
                          <td className="align-top">Nilai Penyusutan</td>
                          <td className="align-top">:</td>
                          <td className="align-top whitespace-nowrap">{formatRupiahKib(asset.nilai_penyusutan)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* V. CATATAN PENGISI */}
              <div className="flex-1">
                <div className="border-y border-black py-0.5 text-center font-bold">
                  V. CATATAN PENGISI
                </div>
                <div className="p-2">
                  <table className="w-full border-collapse text-[10.5px]">
                    <tbody>
                      <tr>
                        <td className="w-4 align-top">1.</td>
                        <td className="w-32 align-top">Status Penggunaan</td>
                        <td className="w-2 align-top">:</td>
                        <td className="align-top break-words">{statusPenggunaan}</td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top">Digunakan oleh/untuk *)</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{digunakanOleh}</td>
                      </tr>
                      <tr>
                        <td className="align-top">3.</td>
                        <td className="align-top">Status Hukum</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{statusHukum}</td>
                      </tr>
                      <tr>
                        <td className="align-top">4.</td>
                        <td className="align-top">Catatan Lainnya</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{catatanLainnya}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* PHOTO ROW: FOTO 1 | FOTO 2 | FOTO 3 | FOTO 4 */}
          <div className="border-t border-black">
            <div className="grid grid-cols-4 border-b border-black text-center font-normal">
              <div className="py-0.5">FOTO 1</div>
              <div className="py-0.5">FOTO 2</div>
              <div className="py-0.5">FOTO 3</div>
              <div className="py-0.5">FOTO 4</div>
            </div>
            <div className="grid grid-cols-4 gap-3 px-4 py-3 min-h-[145px] items-center">
              {photoSlots.map((photo, idx) => (
                <div key={`kib-photo-${idx}`} className="flex h-[125px] items-center justify-center overflow-hidden">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.url}
                      alt={photo.caption}
                      onError={handleAssetImageError}
                      className="max-h-[125px] max-w-full object-contain border border-slate-200"
                    />
                  ) : (
                    <div className="flex h-[110px] w-full items-center justify-center border border-dashed border-slate-300 text-[9px] text-slate-400">
                      Foto {idx + 1} belum tersedia
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* FOOTER ROW: Printed Info & QR Code */}
          <div className="border-t border-black px-4 py-3 flex items-start justify-between gap-4 min-h-[115px]">
            <div className="w-[30%]" />
            <div className="flex-1">
              <table className="border-collapse text-[11px]">
                <tbody>
                  <tr>
                    <td className="pr-8 whitespace-nowrap align-top">Dicetak Tanggal</td>
                    <td className="align-top">{printedDate}</td>
                  </tr>
                  <tr>
                    <td className="pr-8 whitespace-nowrap align-top">Pejabat Yang Mencetak</td>
                    <td className="align-top">{printerName}</td>
                  </tr>
                  <tr>
                    <td className="pr-8 whitespace-nowrap align-top">NIP/NRP</td>
                    <td className="align-top">{printerNip}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="shrink-0 flex items-center justify-end pr-2 pt-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`QR Code KIB ${headerCode}`}
                className="h-[82px] w-[82px]"
              />
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
