'use client';

import {
  Building2,
  CheckCircle2,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Trash2,
  X,
} from 'lucide-react';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import type { BmnDisposalProposal } from '@/lib/types';

type BmnDisposalTableProps = {
  loading: boolean;
  proposals: BmnDisposalProposal[];
  isOperator: boolean;
  onSelectProposal: (proposal: BmnDisposalProposal) => void;
  onDelete: (id: number, noSurat: string) => void;
  onUpdateStatus: (id: number, status: string, statusNote?: string) => void;
  formatRupiah: (num: number) => string;
};

export function BmnDisposalTable({
  loading,
  proposals,
  isOperator,
  onSelectProposal,
  onDelete,
  onUpdateStatus,
  formatRupiah,
}: BmnDisposalTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-xs border-collapse">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-[#6A7686]">
            <tr>
              <th className="px-5 py-4 min-w-[240px]">No. Surat & Satker</th>
              <th className="px-5 py-4">Jumlah Barang</th>
              <th className="px-5 py-4">Jenis BMN</th>
              <th className="px-5 py-4">Nilai Perolehan</th>
              <th className="px-5 py-4">Status & Tracking Progress</th>
              <th className="px-5 py-4 text-right">Dokumen & Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-xs font-semibold text-[#6A7686]">
                  Memuat data usulan eliminasi BMN...
                </td>
              </tr>
            ) : proposals.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-xs font-semibold text-[#6A7686]">
                  Belum ada usulan eliminasi BMN yang diajukan.
                </td>
              </tr>
            ) : (
              proposals.map((item) => (
                <tr key={item.id} className="hover:bg-[#F9FAFB]/80 transition">
                  {/* Kolom 1: No. Surat & Satker */}
                  <td className="px-5 py-4 min-w-[240px]">
                    <div className="font-extrabold text-[#080C1A]">{item.no_surat_permohonan}</div>
                    {item.tgl_surat_permohonan && (
                      <div className="text-[11px] font-medium text-slate-500">
                        Tgl: {item.tgl_surat_permohonan}
                      </div>
                    )}
                    <div
                      className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#165DFF] whitespace-normal break-words"
                      title={item.nama_satker}
                    >
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        [{extract6DigitKodeSatker(item.kode_satker)}] {item.nama_satker}
                      </span>
                    </div>
                  </td>

                  {/* Kolom 2: Jumlah Barang */}
                  <td className="px-5 py-4 font-bold text-[#080C1A]">
                    {item.jumlah_barang ? `${item.jumlah_barang.toLocaleString('id-ID')} Item` : '-'}
                  </td>

                  {/* Kolom 3: Jenis Barang */}
                  <td className="px-5 py-4 font-medium text-[#080C1A]">
                    <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                      {item.jenis_barang || 'BMN Umum'}
                    </span>
                  </td>

                  {/* Kolom 4: Nilai Perolehan */}
                  <td className="px-5 py-4 font-extrabold text-emerald-600">
                    {formatRupiah(Number(item.nilai_perolehan) || 0)}
                  </td>

                  {/* Kolom 5: Status & Tracking Progress */}
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1.5 min-w-[170px]">
                      {item.status === 'disetujui' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Disetujui (SK Terbit)
                        </span>
                      ) : item.status === 'ditolak' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-extrabold text-rose-700 border border-rose-200">
                          <X className="h-3.5 w-3.5" /> Dikembalikan / Ditolak
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 border border-amber-200">
                          <FileText className="h-3.5 w-3.5" /> Menunggu Verifikasi
                        </span>
                      )}

                      {!isOperator && (
                        <select
                          value={item.status || 'menunggu_verifikasi'}
                          onChange={(e) => onUpdateStatus(item.id, e.target.value)}
                          className="mt-0.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 outline-none focus:border-[#165DFF] cursor-pointer"
                        >
                          <option value="menunggu_verifikasi">1. Menunggu Review</option>
                          <option value="dalam_proses">2. Penelitian Tim BMN</option>
                          <option value="disetujui">3. Disetujui & SK Terbit</option>
                          <option value="ditolak">Ditolak / Revisi</option>
                        </select>
                      )}
                    </div>
                  </td>

                  {/* Kolom 6: Dokumen & Aksi */}
                  <td className="px-5 py-4 text-right">
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-xs">
                        {item.surat_permohonan_url && (
                          <a
                            href={item.surat_permohonan_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-700 hover:bg-sky-100 transition"
                            title="Surat Permohonan (PDF)"
                          >
                            <FileText className="h-3 w-3" /> Surat
                          </a>
                        )}
                        {item.sptjm_url && (
                          <a
                            href={item.sptjm_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-700 hover:bg-sky-100 transition"
                            title="SPTJM (PDF)"
                          >
                            <FileCheck className="h-3 w-3" /> SPTJM
                          </a>
                        )}
                        {item.lampiran_url && (
                          <a
                            href={item.lampiran_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 transition"
                            title="Lampiran Rekap BMN (.xlsx / .csv)"
                          >
                            <FileSpreadsheet className="h-3 w-3" /> Lampiran
                          </a>
                        )}
                        {item.sk_tim_url && (
                          <a
                            href={item.sk_tim_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-700 hover:bg-sky-100 transition"
                            title="SK Tim Internal (PDF)"
                          >
                            <FileText className="h-3 w-3" /> SK Tim
                          </a>
                        )}
                        {item.ba_penelitian_url && (
                          <a
                            href={item.ba_penelitian_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-700 hover:bg-sky-100 transition"
                            title="Berita Acara Penelitian (PDF)"
                          >
                            <FileText className="h-3 w-3" /> BA Research
                          </a>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectProposal(item)}
                          className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-slate-700 border border-slate-200/80 shadow-2xs transition-all duration-200 hover:bg-[#165DFF] hover:text-white hover:border-[#165DFF] hover:shadow-md hover:shadow-[#165DFF]/20 active:scale-95 cursor-pointer"
                          title="Lihat Rincian Usulan"
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id, item.no_surat_permohonan)}
                          className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-slate-700 border border-slate-200/80 shadow-2xs transition-all duration-200 hover:bg-rose-600 hover:text-white hover:border-rose-600 hover:shadow-md hover:shadow-rose-600/20 active:scale-95 cursor-pointer"
                          title="Hapus Usulan"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

