'use client';

import { Search } from 'lucide-react';
import { SatkerAutocompleteInput } from '@/components/satker-autocomplete-input';

type BmnDisposalFilterProps = {
  searchTerm: string;
  onSearchChange: (val: string) => void;
  selectedYearFilter: string;
  onYearChange: (val: string) => void;
  selectedMonthFilter: string;
  onMonthChange: (val: string) => void;
  selectedSatkerFilter: string;
  onSatkerChange: (val: string) => void;
  isOperator: boolean;
};

export function BmnDisposalFilter({
  searchTerm,
  onSearchChange,
  selectedYearFilter,
  onYearChange,
  selectedMonthFilter,
  onMonthChange,
  selectedSatkerFilter,
  onSatkerChange,
  isOperator,
}: BmnDisposalFilterProps) {
  return (
    <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-center justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto flex-1">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#6A7686]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari no. surat, jenis barang, Kode Satker (6 digit), atau Nama Satker..."
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] pl-10 pr-4 py-2 text-xs font-medium text-[#080C1A] outline-none focus:border-[#165DFF]"
          />
        </div>

        {/* Filter Year */}
        <select
          value={selectedYearFilter}
          onChange={(e) => onYearChange(e.target.value)}
          className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs font-semibold text-[#080C1A] outline-none focus:border-[#165DFF]"
        >
          <option value="all">🗓️ Semua Tahun</option>
          <option value="2026">Tahun 2026</option>
          <option value="2025">Tahun 2025</option>
          <option value="2024">Tahun 2024</option>
        </select>

        {/* Filter Month */}
        <select
          value={selectedMonthFilter}
          onChange={(e) => onMonthChange(e.target.value)}
          className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs font-semibold text-[#080C1A] outline-none focus:border-[#165DFF]"
        >
          <option value="all">📅 Semua Bulan</option>
          <option value="1">Januari</option>
          <option value="2">Februari</option>
          <option value="3">Maret</option>
          <option value="4">April</option>
          <option value="5">Mei</option>
          <option value="6">Juni</option>
          <option value="7">Juli</option>
          <option value="8">Agustus</option>
          <option value="9">September</option>
          <option value="10">Oktober</option>
          <option value="11">November</option>
          <option value="12">Desember</option>
        </select>
      </div>

      {!isOperator && (
        <div className="w-full sm:w-64">
          <SatkerAutocompleteInput
            value={selectedSatkerFilter}
            onChange={(val, selected) =>
              onSatkerChange(selected?.kode_satker || val.match(/^(\d{6})/)?.[1] || '')
            }
            placeholder="Filter per Satker..."
            compact
          />
        </div>
      )}
    </div>
  );
}

