'use client';

import { Archive, FileText, Landmark } from 'lucide-react';

type BmnDisposalStatsProps = {
  totalUsulan: number;
  totalJumlahBarang: number;
  totalNilaiPerolehan: number;
  formatRupiah: (num: number) => string;
};

export function BmnDisposalStats({
  totalUsulan,
  totalJumlahBarang,
  totalNilaiPerolehan,
  formatRupiah,
}: BmnDisposalStatsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-[#6A7686] uppercase tracking-wider block">Total Usulan</span>
          <strong className="text-2xl font-black text-[#080C1A] mt-1 block">{totalUsulan}</strong>
          <span className="text-[11px] text-[#6A7686]">Usulan eliminasi BMN terdaftar</span>
        </div>
        <div className="h-12 w-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
          <FileText className="h-6 w-6" />
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-[#6A7686] uppercase tracking-wider block">Total Barang</span>
          <strong className="text-2xl font-black text-[#165DFF] mt-1 block">
            {totalJumlahBarang.toLocaleString('id-ID')}
          </strong>
          <span className="text-[11px] text-[#6A7686]">Hasil rekapitulasi lampiran BMN</span>
        </div>
        <div className="h-12 w-12 rounded-xl bg-blue-50 text-[#165DFF] flex items-center justify-center shrink-0">
          <Archive className="h-6 w-6" />
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-[#6A7686] uppercase tracking-wider block">Total Nilai Perolehan</span>
          <strong className="text-xl font-black text-emerald-600 mt-1 block">
            {formatRupiah(totalNilaiPerolehan)}
          </strong>
          <span className="text-[11px] text-[#6A7686]">Total estimasi nilai buku BMN</span>
        </div>
        <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
          <Landmark className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

