'use client';

import { Fragment } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  Database,
  FileSpreadsheet,
  FileText,
  MapPin,
  Search,
  Tag,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import type { BmnInventoryItem } from '../bmn-issue-inventory-dashboard';

const formatRupiah = (num?: number | null) => {
  if (!num || isNaN(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
};

type BmnInventoryTableProps = {
  items: BmnInventoryItem[];
  tableSearch: string;
  onTableSearchChange: (search: string) => void;
  tablePage: number;
  tablePageSize: number;
  onTablePageChange: (page: number) => void;
  onTablePageSizeChange: (size: number) => void;
  expandedRowId: string | number | null;
  onToggleExpandRow: (id: string | number) => void;
};

export function BmnInventoryTable({
  items,
  tableSearch,
  onTableSearchChange,
  tablePage,
  tablePageSize,
  onTablePageChange,
  onTablePageSizeChange,
  expandedRowId,
  onToggleExpandRow,
}: BmnInventoryTableProps) {
  // Search filtering
  const filtered = items.filter((item) => {
    if (!tableSearch.trim()) return true;
    const q = tableSearch.toLowerCase().trim();
    return (
      item.title.toLowerCase().includes(q) ||
      item.satker.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.kodeSatker && item.kodeSatker.includes(q)) ||
      (item.assetName && item.assetName.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / tablePageSize));
  const effectivePage = Math.min(tablePage, totalPages);
  const pagedItems = filtered.slice(
    (effectivePage - 1) * tablePageSize,
    effectivePage * tablePageSize
  );

  const handleExportExcel = () => {
    const exportData = filtered.map((item, idx) => ({
      No: idx + 1,
      'Satuan Kerja': item.satker,
      'Kode Satker': item.kodeSatker || '-',
      'Jenis Satker': item.satkerType,
      'Judul Permasalahan': item.title,
      Kategori: item.category,
      'Jenis Pengelolaan': item.jenisPengelolaan || '-',
      Periode: item.periode,
      Status: item.status,
      'Tahap SIMAN': item.stageInfo.displayLabel,
      'Estimasi Nilai Buku': item.nilaiEstimasi || 0,
      'Nama Aset Terkait': item.assetName || '-',
      'Kode Barang': item.kodeBarang || '-',
      NUP: item.nup || '-',
      'Uraian Masalah': item.deskripsiMasalah || '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Daftar DIM BMN');
    XLSX.writeFile(workbook, `DIM_BMN_Export_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      {/* Table Top Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="text-base font-black text-slate-900">
            Daftar Inventaris Masalah BMN (DIM)
          </h4>
          <p className="text-xs text-slate-500">
            Data riil permasalahan terverifikasi dari basis data PostgreSQL
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={tableSearch}
              onChange={(e) => onTableSearchChange(e.target.value)}
              placeholder="Cari dalam tabel..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500"
            />
          </div>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50/50">
        <table className="w-full min-w-[900px] text-left text-xs border-collapse">
          <thead className="border-b border-slate-200 bg-white text-[11px] font-black uppercase tracking-wider text-slate-500">
            <tr>
              <th className="py-3 px-3 text-center w-12">#</th>
              <th className="py-3 px-3 min-w-[220px]">Satker & Judul Masalah</th>
              <th className="py-3 px-3 text-center">Kategori</th>
              <th className="py-3 px-3 text-center">Status</th>
              <th className="py-3 px-3 text-center">Tahap SIMAN</th>
              <th className="py-3 px-3 text-right">Nilai Estimasi</th>
              <th className="py-3 px-3 text-center w-12">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {pagedItems.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-xs font-semibold text-slate-400">
                  Tidak ada data inventaris masalah BMN yang cocok.
                </td>
              </tr>
            ) : (
              pagedItems.map((item, idx) => {
                const isExpanded = expandedRowId === item.id;
                const rowNo = (effectivePage - 1) * tablePageSize + idx + 1;

                return (
                  <Fragment key={item.id}>
                    <tr className="hover:bg-white transition-colors duration-150">
                      <td className="py-3 px-3 text-center font-bold text-slate-400">{rowNo}</td>

                      <td className="py-3 px-3 min-w-[220px]">
                        <div className="font-extrabold text-slate-900 leading-snug">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-sky-700 font-semibold">
                          🏛️ {item.satker}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold border ${
                            item.category === 'Perkara Hukum'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : item.category === 'Sengketa'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-sky-50 text-sky-700 border-sky-200'
                          }`}
                        >
                          {item.category}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black border ${
                            item.status === 'Selesai'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span className="text-[11px] font-bold text-slate-700">
                          {item.stageInfo.shortLabel} ({item.stageInfo.cumulativePct}%)
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-extrabold text-emerald-600 whitespace-nowrap">
                        {formatRupiah(item.nilaiEstimasi)}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleExpandRow(item.id)}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-sky-600" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </button>
                      </td>
                    </tr>

                    {/* Expandable Detail Row */}
                    {isExpanded && (
                      <tr className="bg-slate-100/60">
                        <td colSpan={7} className="px-5 py-3">
                          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 text-xs">
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 p-3 rounded-xl">
                              <div>
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                  Aset Terkait
                                </span>
                                <strong className="text-slate-900 text-[11px]">
                                  {item.assetName || '-'}
                                </strong>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                  Kode Barang / NUP
                                </span>
                                <strong className="text-slate-900 text-[11px]">
                                  {item.kodeBarang || '-'} / {item.nup || '-'}
                                </strong>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                  Jenis Satker
                                </span>
                                <strong className="text-sky-700 text-[11px]">
                                  {item.satkerType}
                                </strong>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                  Jenis Pengelolaan
                                </span>
                                <strong className="text-emerald-700 text-[11px] truncate block" title={item.jenisPengelolaan || '-'}>
                                  {item.jenisPengelolaan || '-'}
                                </strong>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                                  Periode Penyelesaian
                                </span>
                                <strong className="text-indigo-700 text-[11px]">
                                  {item.periode}
                                </strong>
                              </div>
                            </div>

                            {item.deskripsiMasalah && (
                              <div className="p-3 rounded-xl border border-slate-100 bg-white">
                                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                                  Uraian Kasus / Deskripsi:
                                </span>
                                <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                                  {item.deskripsiMasalah}
                                </p>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span>Tampilkan</span>
          <select
            value={tablePageSize}
            onChange={(e) => {
              onTablePageSizeChange(Number(e.target.value));
              onTablePageChange(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <span>data per halaman ({filtered.length} total baris)</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTablePageChange(Math.max(1, effectivePage - 1))}
            disabled={effectivePage === 1}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            ← Sebelumnya
          </button>
          <span className="text-xs font-bold text-slate-600 px-1">
            Hal {effectivePage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => onTablePageChange(Math.min(totalPages, effectivePage + 1))}
            disabled={effectivePage === totalPages}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            Selanjutnya →
          </button>
        </div>
      </div>
    </div>
  );
}

