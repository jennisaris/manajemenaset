'use client';

import { Filter, RotateCcw, Search } from 'lucide-react';
import { ISSUE_STAGE_OPTIONS } from '@/lib/issue-stages';

type SatkerOption = {
  key: string;
  name: string;
  code: string | null;
};

type IssueFilterBarProps = {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  filterSatker: string;
  onSatkerChange: (val: string) => void;
  filterStatus: string;
  onStatusChange: (val: string) => void;
  filterPriority: string;
  onPriorityChange: (val: string) => void;
  onReset: () => void;
  uniqueSatkersWithCode: SatkerOption[];
  filteredCount: number;
  totalCount: number;
};

export function IssueFilterBar({
  searchQuery,
  onSearchChange,
  filterSatker,
  onSatkerChange,
  filterStatus,
  onStatusChange,
  filterPriority,
  onPriorityChange,
  onReset,
  uniqueSatkersWithCode,
  filteredCount,
  totalCount,
}: IssueFilterBarProps) {
  const isFiltered = Boolean(searchQuery || filterSatker || filterStatus || filterPriority);

  return (
    <div className="mb-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 shadow-sm">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-nowrap lg:items-center lg:gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari temuan, kampus, Kode Satker..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 shadow-sm outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:shrink-0">
          {/* Filter Satker */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <select
              value={filterSatker}
              onChange={(e) => onSatkerChange(e.target.value)}
              className="w-full sm:w-auto lg:w-[205px] truncate rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 shadow-sm outline-none transition focus:border-primary"
            >
              <option value="">Semua Satker ({uniqueSatkersWithCode.length})</option>
              {uniqueSatkersWithCode.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name} {s.code ? `(${s.code})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <select
            value={filterStatus}
            onChange={(e) => onStatusChange(e.target.value)}
            className="w-full sm:w-auto lg:w-[215px] truncate rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 shadow-sm outline-none transition focus:border-primary"
          >
            <option value="">Semua Tahap Status</option>
            {ISSUE_STAGE_OPTIONS.map((stg) => (
              <option key={stg.key} value={stg.key}>
                {stg.displayLabel}
              </option>
            ))}
          </select>

          {/* Filter Prioritas */}
          <select
            value={filterPriority}
            onChange={(e) => onPriorityChange(e.target.value)}
            className="w-full sm:w-auto lg:w-[140px] shrink-0 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 shadow-sm outline-none transition focus:border-primary"
          >
            <option value="">Semua Prioritas</option>
            <option value="Mendesak">Mendesak</option>
            <option value="Tinggi">Tinggi</option>
            <option value="Sedang">Sedang</option>
            <option value="Rendah">Rendah</option>
          </select>

          {/* Reset Button */}
          {isFiltered && (
            <button
              type="button"
              onClick={onReset}
              title="Reset Filter"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Filter stats badge */}
      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 font-medium border-t border-slate-200/60 pt-2">
        <span>
          Menampilkan <strong>{filteredCount}</strong> dari <strong>{totalCount}</strong> permasalahan BMN
          {filterSatker ? (() => {
            const active = uniqueSatkersWithCode.find((s) => s.key === filterSatker);
            return active ? ` • Kampus: ${active.name}${active.code ? ` (${active.code})` : ''}` : ` • Kampus: ${filterSatker}`;
          })() : ''}
        </span>
        <span className="text-slate-400 font-normal">Prioritas 1 Rencana Aksi Kemdiktisaintek</span>
      </div>
    </div>
  );
}

