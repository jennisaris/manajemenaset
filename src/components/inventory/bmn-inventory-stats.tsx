'use client';

import { BarChart3, Building2, Calendar, CheckCircle2, RotateCcw, TrendingUp } from 'lucide-react';

type BmnInventoryStatsProps = {
  totalSatkerCount: number;
  totalIssueCount: number;
  selesaiCount: number;
  prosesCount: number;
  rataRataProgres: string;
  penyelesaian2026: {
    total: number;
    smt1: number;
    smt2: number;
  };
};

export function BmnInventoryStats({
  totalSatkerCount,
  totalIssueCount,
  selesaiCount,
  prosesCount,
  rataRataProgres,
  penyelesaian2026,
}: BmnInventoryStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {/* 1. Total Satker/Instansi */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-sky-300 transition-all flex flex-col justify-between">
        <div className="flex items-center gap-2 text-slate-600">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-sky-50 text-sky-600 border border-sky-100">
            <Building2 className="h-4 w-4" />
          </div>
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
            Total Satker/Instansi
          </span>
        </div>
        <div className="mt-2 text-center">
          <strong className="text-3xl font-black text-slate-900 tracking-tight block">
            {totalSatkerCount}
          </strong>
        </div>
        <div className="mt-1 text-center">
          <span className="text-[10px] text-slate-400 font-semibold">Instansi Terdampak</span>
        </div>
      </div>

      {/* 2. Total Permasalahan */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-indigo-300 transition-all flex flex-col justify-between">
        <div className="flex items-center gap-2 text-slate-600">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
            <BarChart3 className="h-4 w-4" />
          </div>
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
            Total Permasalahan
          </span>
        </div>
        <div className="mt-2 text-center">
          <strong className="text-3xl font-black text-indigo-700 tracking-tight block">
            {totalIssueCount}
          </strong>
        </div>
        <div className="mt-1 text-center">
          <span className="text-[10px] text-slate-400 font-semibold">Kasus Terdata</span>
        </div>
      </div>

      {/* 3. Selesai */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-emerald-300 transition-all flex flex-col justify-between">
        <div className="flex items-center gap-2 text-slate-600">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
            Selesai
          </span>
        </div>
        <div className="mt-2 text-center">
          <strong className="text-3xl font-black text-emerald-600 tracking-tight block">
            {selesaiCount}
          </strong>
        </div>
        <div className="mt-1 text-center">
          <span className="text-[10px] text-emerald-700 font-bold">
            {totalIssueCount > 0 ? Math.round((selesaiCount / totalIssueCount) * 100) : 0}% Tuntas
          </span>
        </div>
      </div>

      {/* 4. Dalam Proses */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-amber-300 transition-all flex flex-col justify-between">
        <div className="flex items-center gap-2 text-slate-600">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
            <RotateCcw className="h-4 w-4" />
          </div>
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
            Dalam Proses
          </span>
        </div>
        <div className="mt-2 text-center">
          <strong className="text-3xl font-black text-amber-600 tracking-tight block">
            {prosesCount}
          </strong>
        </div>
        <div className="mt-1 text-center">
          <span className="text-[10px] text-amber-700 font-bold">
            {totalIssueCount > 0 ? Math.round((prosesCount / totalIssueCount) * 100) : 0}% Penanganan
          </span>
        </div>
      </div>

      {/* 5. Rata-Rata Progres */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-blue-300 transition-all flex flex-col justify-between">
        <div className="flex items-center gap-2 text-slate-600">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
            <TrendingUp className="h-4 w-4" />
          </div>
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
            Rata-Rata Progres
          </span>
        </div>
        <div className="mt-2 text-center">
          <strong className="text-3xl font-black text-blue-600 tracking-tight block">
            {rataRataProgres}
          </strong>
        </div>
        <div className="mt-1 text-center">
          <span className="text-[10px] text-slate-400 font-semibold">Tahapan Warkah</span>
        </div>
      </div>

      {/* 6. Penyelesaian Tahun 2026 */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-violet-300 transition-all flex flex-col justify-between">
        <div className="flex items-center gap-2 text-slate-600">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-violet-50 text-violet-600 border border-violet-100">
            <Calendar className="h-4 w-4" />
          </div>
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
            Penyelesaian Tahun 2026
          </span>
        </div>
        <div className="mt-2 text-center">
          <strong className="text-3xl font-black text-violet-700 tracking-tight block">
            {penyelesaian2026.total}
          </strong>
        </div>
        <div className="mt-1 text-center">
          <span className="text-[10px] text-slate-500 font-extrabold">
            Semester I: {penyelesaian2026.smt1} | Semester II: {penyelesaian2026.smt2}
          </span>
        </div>
      </div>
    </div>
  );
}
