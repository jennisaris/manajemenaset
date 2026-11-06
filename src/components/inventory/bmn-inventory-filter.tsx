'use client';

import { ArrowUpDown, Check, Filter, Search } from 'lucide-react';
import type { IssueCategoryType } from '../bmn-issue-inventory-dashboard';

type BmnInventoryFilterProps = {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  selectedSatker: string;
  onSelectSatker: (satker: string) => void;
  satkerSearch: string;
  onSatkerSearchChange: (search: string) => void;
  satkerList: string[];
  categoryCounts: Record<string, number>;
  satkerCounts: Record<string, number>;
  totalRawItems: number;
};

export function BmnInventoryFilter({
  selectedCategory,
  onSelectCategory,
  selectedSatker,
  onSelectSatker,
  satkerSearch,
  onSatkerSearchChange,
  satkerList,
  categoryCounts,
  satkerCounts,
  totalRawItems,
}: BmnInventoryFilterProps) {
  // Filter satker options by search
  const filteredSatkers = satkerList.filter((s) =>
    s.toLowerCase().includes(satkerSearch.toLowerCase())
  );

  return (
    <div className="h-[285px] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs flex flex-col justify-between">
      {/* 1. Slicer Kategori Kasus (Top Section) */}
      <div>
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-1.5">
          <div className="flex items-center gap-1.5">
            <Filter className="h-3 w-3 text-sky-600" />
            <h4 className="text-[11px] font-black text-slate-800 uppercase tracking-wider">
              Kategori Kasus
            </h4>
          </div>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="text-[10px] font-bold text-sky-600 hover:text-sky-800 transition cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Compact Grid Pills */}
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`rounded-lg px-2 py-1 text-[11px] font-bold transition flex items-center justify-between cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-sky-600 text-white shadow-2xs font-extrabold'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-100'
            }`}
          >
            <span className="truncate">Semua</span>
            <span
              className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-full ${
                selectedCategory === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {totalRawItems}
            </span>
          </button>

          {(['Administrasi', 'Perkara Hukum', 'Sengketa'] as IssueCategoryType[]).map((cat) => {
            const isSelected = selectedCategory === cat;
            const count = categoryCounts[cat] || 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(isSelected ? 'all' : cat)}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-sky-600 text-white shadow-2xs font-extrabold'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-100'
                }`}
              >
                <span className="truncate">{cat}</span>
                <span
                  className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Slicer Satker/Instansi (Bottom Section) */}
      <div className="flex-1 flex flex-col justify-between pt-2 border-t border-slate-100 mt-2 min-h-0">
        <div className="flex items-center justify-between pb-1.5">
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="h-3 w-3 text-sky-600" />
            <h4 className="text-[11px] font-black text-slate-800 uppercase tracking-wider">
              Satker/Instansi
            </h4>
          </div>
          {selectedSatker !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectSatker('all')}
              className="text-[10px] font-bold text-sky-600 hover:text-sky-800 transition cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Quick Search */}
        <div className="relative mb-1">
          <Search className="pointer-events-none absolute left-2 top-2 h-3 w-3 text-slate-400" />
          <input
            type="text"
            value={satkerSearch}
            onChange={(e) => onSatkerSearchChange(e.target.value)}
            placeholder="Cari satker / kampus..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1 pl-7 pr-2.5 text-[11px] font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white transition"
          />
        </div>

        {/* Scrollable list of Satkers */}
        <div className="flex-1 max-h-[88px] overflow-y-auto space-y-0.5 pr-1">
          <button
            type="button"
            onClick={() => onSelectSatker('all')}
            className={`w-full rounded-md px-2 py-0.5 text-[11px] font-bold transition flex items-center justify-between cursor-pointer ${
              selectedSatker === 'all'
                ? 'bg-sky-50 border border-sky-200 text-sky-800'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="truncate">Semua Satker ({satkerList.length})</span>
          </button>

          {filteredSatkers.length > 0 ? (
            filteredSatkers.map((s) => {
              const isSelected = selectedSatker.toLowerCase() === s.toLowerCase();
              const count = satkerCounts[s] || 0;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSelectSatker(isSelected ? 'all' : s)}
                  className={`w-full rounded-md px-2 py-0.5 text-[11px] font-medium transition flex items-center justify-between text-left cursor-pointer ${
                    isSelected
                      ? 'bg-sky-600 text-white font-extrabold shadow-2xs'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate max-w-[160px]" title={s}>
                    {s}
                  </span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="py-2 text-center text-[10px] text-slate-400">
              Satker tidak ditemukan
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
