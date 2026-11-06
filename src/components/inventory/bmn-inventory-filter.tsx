'use client';

import { Filter, RotateCcw, Search } from 'lucide-react';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';

type BmnInventoryFilterProps = {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  selectedSatker: string;
  onSelectSatker: (satker: string) => void;
  satkerSearch: string;
  onSatkerSearchChange: (search: string) => void;
  satkerList: string[];
  totalRawItems: number;
  filteredCount: number;
};

export function BmnInventoryFilter({
  selectedCategory,
  onSelectCategory,
  selectedSatker,
  onSelectSatker,
  satkerSearch,
  onSatkerSearchChange,
  satkerList,
  totalRawItems,
  filteredCount,
}: BmnInventoryFilterProps) {
  const isFiltered = selectedCategory !== 'all' || selectedSatker !== 'all';

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> Kategori:
          </span>
          {['all', 'Sengketa', 'Perkara Hukum', 'Administrasi'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? 'Semua Kasus' : cat}
            </button>
          ))}
        </div>

        {/* Satker Filter & Search */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedSatker}
              onChange={(e) => onSelectSatker(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value="all">Semua Satuan Kerja ({satkerList.length})</option>
              {satkerList.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                onSelectSatker('all');
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2 font-medium">
        <span>
          Menampilkan <strong>{filteredCount}</strong> dari <strong>{totalRawItems}</strong>{' '}
          permasalahan BMN
        </span>
        <span className="text-slate-400">Klasifikasi SIMAN Kemdiktisaintek</span>
      </div>
    </div>
  );
}

