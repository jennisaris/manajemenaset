'use client';

import { Fragment } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Filter,
  Search,
} from 'lucide-react';
import type { UniversityIssueData } from './university-issue-health-section';

export type UniversityIssueItem = {
  id: number;
  title: string;
  issueType: string;
  category: string;
  namaBarang: string | null;
  nup: string | null;
  description: string | null;
  status: string;
  isResolved: boolean;
  progress: number;
  stageLabel: string;
};

type UniversityIssueTableProps = {
  data: UniversityIssueData[];
  expandedUniversity: string | null;
  onToggleExpand: (uni: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  issueStatusFilter: 'all' | 'issues_only' | 'clean_only';
  onStatusFilterChange: (filter: 'all' | 'issues_only' | 'clean_only') => void;
  issueSortBy: 'most_issues' | 'highest_health' | 'total_assets' | 'alphabetical';
  onSortByChange: (
    sort: 'most_issues' | 'highest_health' | 'total_assets' | 'alphabetical'
  ) => void;
  detailFilter: 'all' | 'unresolved' | 'resolved';
  onDetailFilterChange: (filter: 'all' | 'unresolved' | 'resolved') => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  pageSize: number;
};

function getUniversityInitials(name: string): string {
  const clean = name.replace(/^\[\d+\]\s*/, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || 'UN';
}

function getIssueTypeLabel(issueType: string): string {
  const labels: Record<string, string> = {
    sengketa_tanah: 'Sengketa Tanah',
    sengketa_lahan: 'Sengketa Lahan',
    klaim_pihak_ketiga: 'Klaim Pihak Ketiga',
    dokumen_bermasalah: 'Dokumen Bermasalah',
    batas_lahan_tidak_jelas: 'Batas Lahan Tidak Jelas',
    utilisasi_tidak_sesuai: 'Utilisasi Tidak Sesuai',
    bangunan_rusak: 'Bangunan Rusak',
    aset_dikuasai_pihak_lain: 'Aset Dikuasai Pihak Lain',
    konflik_kontrak: 'Konflik Kontrak',
  };
  return labels[issueType] || issueType.replaceAll('_', ' ') || 'Lainnya';
}

export function UniversityIssueTable({
  data,
  expandedUniversity,
  onToggleExpand,
  searchQuery,
  onSearchChange,
  issueStatusFilter,
  onStatusFilterChange,
  issueSortBy,
  onSortByChange,
  detailFilter,
  onDetailFilterChange,
  currentPage,
  totalPages,
  onPageChange,
  pageSize,
}: UniversityIssueTableProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
      {/* Table Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-5">
        <div>
          <h4 className="text-lg font-black text-slate-900">
            Daftar Portofolio & Status Kesehatan per Kampus
          </h4>
          <p className="text-xs text-slate-500">
            Audit rincian aset tanah & bangunan serta monitoring progres penyelesaian DIM BMN
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari kampus / kode satker..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 transition"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={issueStatusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value as any)}
              className="bg-transparent font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">Semua Kondisi</option>
              <option value="issues_only">Ada Masalah Saja</option>
              <option value="clean_only">Bersih / Bebas Isu</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={issueSortBy}
              onChange={(e) => onSortByChange(e.target.value as any)}
              className="bg-transparent font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="most_issues">Urut: Masalah Terbanyak</option>
              <option value="highest_health">Urut: Kesehatan Tertinggi</option>
              <option value="total_assets">Urut: Portofolio Terbesar</option>
              <option value="alphabetical">Urut: Nama Abjad</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50/50">
        <table className="w-full min-w-[900px] text-left text-xs border-collapse">
          <thead className="border-b border-slate-200 bg-white text-[11px] font-black uppercase tracking-wider text-slate-500">
            <tr>
              <th className="py-3 px-3 text-center w-12">#</th>
              <th className="py-3 px-3 min-w-[240px]">Perguruan Tinggi / LLDIKTI</th>
              <th className="py-3 px-3 text-center">Komposisi Portofolio</th>
              <th className="py-3 px-3 text-center">Aset Normal</th>
              <th className="py-3 px-3 text-center">Aset Bermasalah</th>
              <th className="py-3 px-3 min-w-[150px]">Rasio Kesehatan</th>
              <th className="py-3 px-3 text-center">Status Mitigasi</th>
              <th className="py-3 px-3 text-center w-12">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {data.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-xs font-semibold text-slate-400">
                  Tidak ada data perguruan tinggi yang memenuhi kriteria filter.
                </td>
              </tr>
            ) : (
              data.map((item) => {
                const isExpanded = expandedUniversity === item.university;
                const initials = getUniversityInitials(item.university);

                return (
                  <Fragment key={item.university}>
                    <tr className="hover:bg-white transition-colors duration-150">
                      {/* Rank Label */}
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-200 text-[11px] font-black text-slate-800">
                          {item.rank}
                        </span>
                      </td>

                      {/* University Name + Initials */}
                      <td className="py-3 px-3 min-w-[240px]">
                        <button
                          type="button"
                          onClick={() => onToggleExpand(item.university)}
                          className="group flex items-center gap-2.5 text-left w-full cursor-pointer"
                        >
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-[11px] font-extrabold text-sky-800 group-hover:bg-sky-200 transition">
                            {initials}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-900 group-hover:text-sky-600 transition leading-snug line-clamp-1">
                              {item.university}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              Total: {item.totalAssets} Unit Portofolio
                            </span>
                          </div>
                        </button>
                      </td>

                      {/* Land & Building Composition */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                          <span
                            className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700 border border-amber-200/60"
                            title="Aset Tanah"
                          >
                            🌾 {item.landAssets}
                          </span>
                          <span
                            className="rounded-md bg-sky-50 px-2 py-0.5 text-sky-700 border border-sky-200/60"
                            title="Aset Bangunan"
                          >
                            🏢 {item.buildingAssets}
                          </span>
                        </div>
                      </td>

                      {/* Normal Assets */}
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          {item.normalAssets} Unit
                        </span>
                      </td>

                      {/* Problematic Assets */}
                      <td className="py-3 px-3 text-center">
                        {item.problematicAssets > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-black text-rose-700 border border-rose-200 shadow-2xs">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {item.problematicAssets} Unit
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">0 Unit</span>
                        )}
                      </td>

                      {/* Visual Health Progress Bar */}
                      <td className="py-3 px-3 min-w-[150px]">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-slate-800 font-black">
                              {item.healthPercentage}%
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {item.normalAssets}/{item.totalAssets} Sehat
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 flex">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-l-full transition-all duration-500"
                              style={{ width: `${item.healthPercentage}%` }}
                            />
                            <div
                              className="h-full bg-gradient-to-r from-rose-400 to-rose-600 rounded-r-full transition-all duration-500"
                              style={{ width: `${item.problemPercentage}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Flowbite Status Badge */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {item.problematicAssets === 0 ? (
                          <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 border border-emerald-200">
                            ● Bebas Isu
                          </span>
                        ) : item.healthPercentage >= 90 ? (
                          <span className="inline-flex items-center rounded-md bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 border border-amber-200">
                            ▲ Ringan
                          </span>
                        ) : item.healthPercentage >= 75 ? (
                          <span className="inline-flex items-center rounded-md bg-orange-50 px-2.5 py-1 text-[11px] font-extrabold text-orange-700 border border-orange-200">
                            ⚠ Perhatian
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-rose-50 px-2.5 py-1 text-[11px] font-extrabold text-rose-700 border border-rose-200">
                            🚨 Prioritas
                          </span>
                        )}
                      </td>

                      {/* Accordion Action Chevron */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleExpand(item.university)}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                          title={isExpanded ? 'Tutup Rincian' : 'Buka Rincian Kasus'}
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-sky-600" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          )}
                        </button>
                      </td>
                    </tr>

                    {/* Accordion Detail: Individual Case Breakdown */}
                    {isExpanded && (
                      <tr className="bg-slate-100/60">
                        <td colSpan={8} className="px-5 py-4">
                          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                            {/* Header: Judul & Tab Filter Status */}
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3.5">
                              <div className="flex items-start gap-2.5">
                                <div className="rounded-xl bg-rose-50 p-2 text-rose-600 border border-rose-100">
                                  <AlertCircle className="h-5 w-5" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-black text-slate-900">
                                      Rincian Kasus & Progres Mitigasi: {item.university}
                                    </span>
                                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-black text-slate-700">
                                      {item.totalIssues} Kasus Tercatat
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    Penyelesaian:&nbsp;
                                    <span className="font-extrabold text-emerald-700">
                                      {item.resolvedIssues} Kasus Selesai
                                    </span>
                                    &nbsp;dan&nbsp;
                                    <span className="font-extrabold text-amber-700">
                                      {item.totalIssues - item.resolvedIssues} Kasus Dalam
                                      Penanganan
                                    </span>
                                  </p>
                                </div>
                              </div>

                              {/* Tab Filter Selesai vs Belum Selesai */}
                              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-[11px] font-bold">
                                <button
                                  type="button"
                                  onClick={() => onDetailFilterChange('all')}
                                  className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                                    detailFilter === 'all'
                                      ? 'bg-white text-slate-900 shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  Semua ({item.totalIssues})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDetailFilterChange('unresolved')}
                                  className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                                    detailFilter === 'unresolved'
                                      ? 'bg-rose-500 text-white shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  Dalam Penanganan ({item.totalIssues - item.resolvedIssues})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDetailFilterChange('resolved')}
                                  className={`rounded-lg px-3 py-1 transition cursor-pointer ${
                                    detailFilter === 'resolved'
                                      ? 'bg-emerald-600 text-white shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  Selesai ({item.resolvedIssues})
                                </button>
                              </div>
                            </div>

                            {/* Summary Cards of Issue Categories */}
                            {item.issueBreakdown.length > 0 && (
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {item.issueBreakdown.map((ib) => (
                                  <div
                                    key={ib.label}
                                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                                  >
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block truncate">
                                      {ib.label}
                                    </span>
                                    <strong className="text-base font-black text-slate-900 mt-0.5 block">
                                      {ib.count} Kasus
                                    </strong>
                                    <span className="text-[10px] font-bold text-sky-600">
                                      Progres rata-rata: {ib.progress}%
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Cards of Individual Issues */}
                            <div className="grid gap-2.5 max-h-96 overflow-y-auto pr-1">
                              {item.issueList
                                .filter((issue) => {
                                  if (detailFilter === 'unresolved') return !issue.isResolved;
                                  if (detailFilter === 'resolved') return issue.isResolved;
                                  return true;
                                })
                                .map((issue) => (
                                  <div
                                    key={issue.id}
                                    className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs hover:border-slate-300 transition"
                                  >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                      <div className="space-y-1 flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="font-extrabold text-xs text-slate-900">
                                            {issue.title}
                                          </span>
                                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                            {getIssueTypeLabel(issue.issueType)}
                                          </span>
                                          {issue.nup && (
                                            <span className="text-[10px] text-slate-400 font-mono">
                                              NUP: {issue.nup}
                                            </span>
                                          )}
                                        </div>
                                        {issue.description && (
                                          <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                                            {issue.description}
                                          </p>
                                        )}
                                      </div>

                                      <div className="flex items-center gap-2 shrink-0">
                                        <div className="text-right">
                                          <span className="text-[10px] text-slate-400 font-medium block">
                                            {issue.stageLabel}
                                          </span>
                                          <span className="text-xs font-black text-slate-800">
                                            {issue.progress}%
                                          </span>
                                        </div>
                                        {issue.isResolved ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 border border-emerald-200">
                                            <CheckCircle className="h-3 w-3" /> Selesai
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 border border-amber-200">
                                            Proses
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                            </div>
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
        <span className="text-xs text-slate-500 font-medium">
          Halaman {currentPage} dari {totalPages} ({data.length} kampus ditampilkan)
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            ← Sebelumnya
          </button>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
          >
            Selanjutnya →
          </button>
        </div>
      </div>
    </div>
  );
}

