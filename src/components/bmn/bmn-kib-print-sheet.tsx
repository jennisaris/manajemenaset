'use client';

import { ArrowLeft, Printer } from 'lucide-react';
import type { BmnAssetItem, BmnCategoryType } from '@/lib/types';

type BmnKibPrintSheetProps = {
  item: BmnAssetItem;
  category: BmnCategoryType;
  printedDate: string;
  printerName: string;
  printerNip: string;
  qrDataUrl: string;
};

const CATEGORY_META: Record<
  BmnCategoryType,
  {
    title: string;
    bidang: string;
    kelompok: string;
    subKelompok: string;
  }
> = {
  alat_angkutan: {
    title: 'ALAT ANGKUTAN BERMOTOR',
    bidang: 'PERALATAN DAN MESIN',
    kelompok: 'ALAT ANGKUTAN',
    subKelompok: 'ALAT ANGKUTAN DARAT BERMOTOR',
  },
  khusus_tik: {
    title: 'PERALATAN DAN MESIN KHUSUS TIK',
    bidang: 'PERALATAN DAN MESIN',
    kelompok: 'KOMPUTER & PERANGKAT TIK',
    subKelompok: 'PERALATAN DAN MESIN KHUSUS TIK',
  },
  non_tik: {
    title: 'PERALATAN DAN MESIN NON TIK',
    bidang: 'PERALATAN DAN MESIN',
    kelompok: 'PERALATAN DAN MESIN NON TIK',
    subKelompok: 'ALAT KANTOR, RUMAH TANGGA & LAINNYA',
  },
};

function formatDateYmd(raw?: string | null): string {
  if (!raw) return '-';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toISOString().slice(0, 10);
}

export function BmnKibPrintSheet({
  item,
  category,
  printedDate,
  printerName,
  printerNip,
  qrDataUrl,
}: BmnKibPrintSheetProps) {
  const meta = CATEGORY_META[category];

  const headerCode = item.kode_barang
    ? `${item.kode_barang}${item.nup ? `.${item.nup}` : ''}`
    : `BMN-${item.id}`;

  const uapb = 'Kementerian Pendidikan Tinggi, Sains, dan Teknologi';
  const uappbE1 = 'Sekretariat Jenderal';
  const uappbW = 'Kantor Pusat - Sekjen';

  const kodeUakpb = item.kode_satker || '-';
  const namaUakpb = item.nama_satker || '-';
  const koordinat =
    item.latitude !== null &&
    item.latitude !== undefined &&
    item.longitude !== null &&
    item.longitude !== undefined
      ? `${item.latitude}, ${item.longitude}`
      : '-';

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
            <p className="text-xs font-extrabold text-slate-900">
              Pratinjau Cetak KIB ({meta.title}) — {headerCode}
            </p>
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
          <h2 className="text-[12px] font-bold tracking-wide uppercase">{meta.title}</h2>
        </div>

        <div className="mt-1.5 flex justify-center">
          <table className="border-collapse text-[11px]">
            <tbody>
              <tr>
                <td className="pr-4 font-bold whitespace-nowrap align-top">BIDANG</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{meta.bidang}</td>
              </tr>
              <tr>
                <td className="pr-4 font-bold whitespace-nowrap align-top">KELOMPOK</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{item.jenis_bmn || meta.kelompok}</td>
              </tr>
              <tr>
                <td className="pr-4 font-bold whitespace-nowrap align-top">SUB KELOMPOK</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{meta.subKelompok}</td>
              </tr>
              <tr>
                <td className="pr-4 font-bold whitespace-nowrap align-top">SUB-SUB KELOMPOK</td>
                <td className="pr-1.5 align-top">:</td>
                <td className="align-top">{item.nama_barang || '-'}</td>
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
                        <td className="w-32 align-top pr-1">Nama Barang</td>
                        <td className="w-2 align-top">:</td>
                        <td className="align-top break-words">{item.nama_barang || '-'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top pr-1">Jenis BMN</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{item.jenis_bmn || meta.title}</td>
                      </tr>
                      <tr>
                        <td className="align-top">3.</td>
                        <td className="align-top pr-1">Merk</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{item.merk || '-'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">4.</td>
                        <td className="align-top pr-1">Tipe / Model</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{item.tipe || '-'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">5.</td>
                        <td className="align-top pr-1">Kondisi Barang</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{item.kondisi || 'Baik'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">6.</td>
                        <td className="align-top pr-1">Umur Aset</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">
                          {item.umur_aset !== null && item.umur_aset !== undefined
                            ? `${item.umur_aset} Tahun`
                            : '-'}
                        </td>
                      </tr>
                      <tr>
                        <td className="align-top">7.</td>
                        <td className="align-top pr-1">Intra / Extra</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{item.intra_extra || 'Intra'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">8.</td>
                        <td className="align-top pr-1">Henti Guna</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{item.henti_guna || 'Tidak'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">9.</td>
                        <td className="align-top pr-1">Status SBSN</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{item.status_sbsn || '-'}</td>
                      </tr>
                      <tr>
                        <td className="align-top pt-0.5">10.</td>
                        <td className="align-top pt-0.5 pr-1">Koordinat Lokasi</td>
                        <td className="align-top pt-0.5">:</td>
                        <td className="align-top pt-0.5 font-mono text-[10px] break-all">{koordinat}</td>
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
                        <td className="align-top break-words">{namaUakpb}</td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top">Alamat</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{item.alamat_lokasi || '-'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: III. IDENTITAS & PENGADAAN, IV. CATATAN PENGISI */}
            <div className="flex flex-col justify-between">
              <div>
                <div className="border-b border-black py-0.5 text-center font-bold">
                  III. IDENTITAS &amp; STATUS BMN
                </div>
                <div className="p-2">
                  <table className="w-full border-collapse text-[10.5px]">
                    <tbody>
                      <tr>
                        <td className="w-4 align-top">1.</td>
                        <td className="w-32 align-top">Kode Barang</td>
                        <td className="w-2 align-top">:</td>
                        <td className="align-top font-mono">{item.kode_barang || '-'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top">NUP</td>
                        <td className="align-top">:</td>
                        <td className="align-top font-mono">{item.nup || '-'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">3.</td>
                        <td className="align-top">Status BMN</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{item.status_bmn || 'Aktif'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">4.</td>
                        <td className="align-top">Kategori Inventaris</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{meta.title}</td>
                      </tr>
                      <tr>
                        <td className="align-top">5.</td>
                        <td className="align-top">Sumber Dana</td>
                        <td className="align-top">:</td>
                        <td className="align-top">APBN</td>
                      </tr>
                      <tr>
                        <td className="align-top">6.</td>
                        <td className="align-top">Tanggal Pencatatan</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{formatDateYmd(item.created_at)}</td>
                      </tr>
                      <tr>
                        <td className="align-top">7.</td>
                        <td className="align-top">Pembaruan Terakhir</td>
                        <td className="align-top">:</td>
                        <td className="align-top whitespace-nowrap">{formatDateYmd(item.updated_at)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex-1">
                <div className="border-y border-black py-0.5 text-center font-bold">
                  IV. CATATAN PENGISI
                </div>
                <div className="p-2">
                  <table className="w-full border-collapse text-[10.5px]">
                    <tbody>
                      <tr>
                        <td className="w-4 align-top">1.</td>
                        <td className="w-32 align-top">Status Penggunaan</td>
                        <td className="w-2 align-top">:</td>
                        <td className="align-top break-words">
                          {item.henti_guna === 'Ya'
                            ? 'Dihentikan dari penggunaan operasional'
                            : 'Digunakan sendiri untuk operasional'}
                        </td>
                      </tr>
                      <tr>
                        <td className="align-top">2.</td>
                        <td className="align-top">Kondisi Operasional</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{item.kondisi || 'Baik'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">3.</td>
                        <td className="align-top">Pengelompokan</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">{item.intra_extra || 'Intra'}</td>
                      </tr>
                      <tr>
                        <td className="align-top">4.</td>
                        <td className="align-top">Catatan Lainnya</td>
                        <td className="align-top">:</td>
                        <td className="align-top break-words">
                          {[item.merk, item.tipe].filter(Boolean).join(' • ') || '-'}
                        </td>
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
              {[1, 2, 3, 4].map((num) => (
                <div key={`bmn-photo-${num}`} className="flex h-[125px] items-center justify-center overflow-hidden">
                  <div className="flex h-[110px] w-full items-center justify-center border border-dashed border-slate-300 text-[9px] text-slate-400">
                    Foto {num} belum tersedia
                  </div>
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
