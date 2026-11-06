'use client';

import { Download, X } from 'lucide-react';
import type { BmnDisposalProposal } from '@/lib/types';

type BmnDisposalDetailModalProps = {
  selectedProposal: BmnDisposalProposal | null;
  onClose: () => void;
  formatRupiah: (num: number) => string;
};

export function BmnDisposalDetailModal({
  selectedProposal,
  onClose,
  formatRupiah,
}: BmnDisposalDetailModalProps) {
  if (!selectedProposal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4 mb-4">
          <div>
            <h3 className="text-lg font-black text-[#080C1A]">Detail Usulan Eliminasi BMN</h3>
            <p className="text-xs text-[#6A7686]">Rincian berkas dan rekapitulasi data usulan</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl">
            <div>
              <span className="text-[#6A7686] block text-[11px] uppercase font-bold">Nomor Surat</span>
              <strong className="text-[#080C1A] text-sm">{selectedProposal.no_surat_permohonan}</strong>
            </div>
            <div>
              <span className="text-[#6A7686] block text-[11px] uppercase font-bold">Tgl. Surat</span>
              <strong className="text-[#080C1A] text-sm">{selectedProposal.tgl_surat_permohonan || '-'}</strong>
            </div>
            <div>
              <span className="text-[#6A7686] block text-[11px] uppercase font-bold">Satuan Kerja</span>
              <strong className="text-[#165DFF]">
                [{selectedProposal.kode_satker}] {selectedProposal.nama_satker}
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-sky-50/60 p-4 rounded-2xl border border-sky-100">
            <div>
              <span className="text-[#6A7686] block text-[11px]">Jumlah Barang</span>
              <strong className="text-sm font-black text-[#080C1A]">{selectedProposal.jumlah_barang} Unit</strong>
            </div>
            <div>
              <span className="text-[#6A7686] block text-[11px]">Jenis BMN</span>
              <strong className="text-sm font-black text-[#080C1A]">{selectedProposal.jenis_barang || '-'}</strong>
            </div>
            <div>
              <span className="text-[#6A7686] block text-[11px]">Nilai Perolehan</span>
              <strong className="text-sm font-black text-emerald-600">
                {formatRupiah(Number(selectedProposal.nilai_perolehan) || 0)}
              </strong>
            </div>
          </div>

          {/* Progress Stepper Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <span className="font-extrabold text-[#080C1A] block">Tracking Status Proses Usulan:</span>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
              <div
                className={`p-2.5 rounded-xl border ${
                  selectedProposal.status === 'ditolak'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                ✓ 1. Permohonan Diajukan
              </div>
              <div
                className={`p-2.5 rounded-xl border ${
                  ['dalam_proses', 'disetujui'].includes(selectedProposal.status)
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : selectedProposal.status === 'ditolak'
                    ? 'bg-slate-100 text-slate-400 border-slate-200'
                    : 'bg-sky-50 border-sky-200 text-sky-700 animate-pulse'
                }`}
              >
                {['dalam_proses', 'disetujui'].includes(selectedProposal.status)
                  ? '✓ 2. Penelitian Tim BMN'
                  : '⏳ 2. Penelitian Tim BMN'}
              </div>
              <div
                className={`p-2.5 rounded-xl border ${
                  selectedProposal.status === 'disetujui'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-100 text-slate-400 border-slate-200'
                }`}
              >
                {selectedProposal.status === 'disetujui' ? '✓ 3. Disetujui (SK Terbit)' : '⏳ 3. Penerbitan SK'}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="font-extrabold text-[#080C1A] block">Berkas Dokumen Terlampir:</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {selectedProposal.surat_permohonan_url && (
                <a
                  href={selectedProposal.surat_permohonan_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between font-bold text-sky-700 hover:bg-sky-50 transition"
                >
                  <span>Surat Permohonan</span> <Download className="h-4 w-4" />
                </a>
              )}
              {selectedProposal.sptjm_url && (
                <a
                  href={selectedProposal.sptjm_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between font-bold text-sky-700 hover:bg-sky-50 transition"
                >
                  <span>Surat SPTJM</span> <Download className="h-4 w-4" />
                </a>
              )}
              {selectedProposal.lampiran_url && (
                <a
                  href={selectedProposal.lampiran_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 flex items-center justify-between font-bold text-emerald-700 hover:bg-emerald-100 transition"
                >
                  <span>Lampiran Rekap (.xlsx/.csv)</span> <Download className="h-4 w-4" />
                </a>
              )}
              {selectedProposal.sk_tim_url && (
                <a
                  href={selectedProposal.sk_tim_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between font-bold text-sky-700 hover:bg-sky-50 transition"
                >
                  <span>SK Tim Internal</span> <Download className="h-4 w-4" />
                </a>
              )}
              {selectedProposal.ba_penelitian_url && (
                <a
                  href={selectedProposal.ba_penelitian_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between font-bold text-sky-700 hover:bg-sky-50 transition"
                >
                  <span>BA Penelitian BMN</span> <Download className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {selectedProposal.catatan && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
              <strong className="block text-[11px] uppercase">Catatan:</strong>
              <span>{selectedProposal.catatan}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

