'use client';

import { Building2, Calendar, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';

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
      {/* 1. Total Satker Terdampak */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-[11px] font-bold uppercase tracking-wider">Satker</span>
          <Building2 className="h-4 w-4 text-sky-600" />
        </div>
        <strong className="text-2xl font-black text-slate-900 mt-1 block">
          {totalSatkerCount}
        </strong>
        <span className="text-[10px] text-slate-400 font-medium">Instansi Terdampak</span>
      </div>

      {/* 2. Total Permasalahan */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-[11px] font-bold uppercase tracking-wider">Total Kasus</span>
          <ShieldAlert className="h-4 w-4 text-rose-600" />
        </div>
        <strong className="text-2xl font-black text-rose-600 mt-1 block">
          {totalIssueCount}
        </strong>
        <span className="text-[10px] text-slate-400 font-medium">Permasalahan BMN</span>
      </div>

      {/* 3. Kasus Selesai */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-[11px] font-bold uppercase tracking-wider">Selesai</span>
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        </div>
        <strong className="text-2xl font-black text-emerald-600 mt-1 block">
          {selesaiCount}
        </strong>
        <span className="text-[10px] text-emerald-700 font-semibold">
          {totalIssueCount > 0 ? Math.round((selesaiCount / totalIssueCount) * 100) : 0}% Tuntas
        </span>
      </div>

      {/* 4. Kasus Dalam Proses */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-[11px] font-bold uppercase tracking-wider">Dalam Proses</span>
          <RotateCcw className="h-4 w-4 text-amber-600" />
        </div>
        <strong className="text-2xl font-black text-amber-600 mt-1 block">
          {prosesCount}
        </strong>
        <span className="text-[10px] text-amber-700 font-semibold">Tahap Penanganan</span>
      </div>

      {/* 5. Rata-rata Progres */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-[11px] font-bold uppercase tracking-wider">Progres</span>
          <CheckCircle2 className="h-4 w-4 text-sky-600" />
        </div>
        <strong className="text-2xl font-black text-sky-600 mt-1 block">
          {rataRataProgres}
        </strong>
        <span className="text-[10px] text-slate-400 font-medium">Penyelesaian Rata-rata</span>
      </div>

      {/* 6. Target Penyelesaian 2026 */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between text-slate-500">
          <span className="text-[11px] font-bold uppercase tracking-wider">Target 2026</span>
          <Calendar className="h-4 w-4 text-indigo-600" />
        </div>
        <strong className="text-2xl font-black text-indigo-600 mt-1 block">
          {penyelesaian2026.total}
        </strong>
        <span className="text-[10px] text-slate-400 font-medium">
          SMT I ({penyelesaian2026.smt1}) • SMT II ({penyelesaian2026.smt2})
        </span>
      </div>
    </div>
  );
}

