'use client';

import { ArrowUpDown, Check, Filter, RotateCcw, Search } from 'lucide-react';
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
  const isFiltered = selectedCategory !== 'all' || selectedSatker !== 'all';

  // Filter satker options by search
  const filteredSatkers = satkerList.filter((s) =>
    s.toLowerCase().includes(satkerSearch.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Slicer 1: Kategori Kasus */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-sky-600" />
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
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

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`w-full rounded-xl px-2.5 py-1.5 text-xs font-bold transition flex items-center justify-between cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-sky-600 text-white shadow-2xs'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>Semua Kategori</span>
            <span
              className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                selectedCategory === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-500'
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
                className={`w-full rounded-xl px-2.5 py-1.5 text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  {isSelected && <Check className="h-3 w-3 shrink-0" />}
                  <span className="truncate">{cat}</span>
                </div>
                <span
                  className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Slicer 2: Satker/Instansi */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="h-3.5 w-3.5 text-sky-600" />
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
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
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={satkerSearch}
            onChange={(e) => onSatkerSearchChange(e.target.value)}
            placeholder="Cari satker..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white transition"
          />
        </div>

        {/* Scrollable list of Satkers */}
        <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => onSelectSatker('all')}
            className={`w-full rounded-lg px-2 py-1 text-xs font-bold transition flex items-center justify-between cursor-pointer ${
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
                  className={`w-full rounded-lg px-2 py-1 text-xs font-medium transition flex items-center justify-between text-left cursor-pointer ${
                    isSelected
                      ? 'bg-sky-600 text-white font-extrabold shadow-2xs'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate max-w-[170px]" title={s}>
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
            <div className="py-4 text-center text-[11px] text-slate-400">
              Satker tidak ditemukan
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
