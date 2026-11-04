'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  CheckCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Filter,
  Handshake,
  Layers,
  School,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Asset, AssetIssue, Utilization } from '@/lib/types';
import { formatArea } from '@/lib/geo';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import { getOfficialSatker } from '@/lib/satker-data';
import { getIssueStageInfo, getStageLabelFromPercentage } from '@/lib/issue-stages';

function getShortUniversityName(fullName: string): string {
  const clean = fullName.replace(/^\[\d+\]\s*/, '').trim();
  if (clean.length > 20) {
    return clean.slice(0, 18) + '…';
  }
  return clean;
}

function getUniversityInitials(name: string): string {
  const clean = name.replace(/^\[\d+\]\s*/, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || 'UN';
}

function getNormalizedUniversityKey(asset: { campus_name?: string | null; nama_satker?: string | null; kode_satker?: string | null }): string {
  const code6 = extract6DigitKodeSatker(asset.kode_satker);
  const official = getOfficialSatker(code6) || getOfficialSatker(asset.nama_satker) || getOfficialSatker(asset.campus_name);
  if (official) {
    return `[${official.kode_satker}] ${official.nama_satker}`;
  }
  let rawName = (asset.nama_satker || asset.campus_name || 'Kampus Utama').trim();
  rawName = rawName.replace(/^\[\d{6}\]\s*/, '').replace(/^\d{6}\s*-\s*/, '').trim();
  if (code6 && rawName) {
    return `[${code6}] ${rawName}`;
  }
  if (code6) return `[${code6}]`;
  return rawName || 'Kampus Utama';
}

const colors = {
  emerald: '#10b981',
  emeraldDark: '#047857',
  sky: '#0284c7',
  rose: '#e11d48',
  amber: '#f59e0b',
  slate: '#64748b',
};

function getIssueStageProgress(status: string): { percentage: number; label: string } {
  const stage = getIssueStageInfo(status);
  return { percentage: stage.cumulativePct, label: stage.displayLabel };
}

function getIssueTypeLabel(issueType: string): string {
  const labels: Record<string, string> = {
    sengketa_tanah: 'Sengketa Tanah',
    sengketa_lahan: 'Sengketa Lahan',
    klaim_pihak_ketiga: 'Klaim Pihak Ketiga',
    dokumen_bermasalah: 'Dokumen Bermasalah',
    batas_lahan_tidak_jelas: 'Batas Lahan Tidak Jelas',
    pemanfaatan_tidak_sesuai: 'Pemanfaatan Tidak Sesuai',
    bangunan_rusak: 'Bangunan Rusak',
    aset_dikuasai_pihak_lain: 'Aset Dikuasai Pihak Lain',
    konflik_kontrak: 'Konflik Kontrak',
  };
  return labels[issueType] || issueType.replaceAll('_', ' ') || 'Lainnya';
}

type UniversityUtilizationData = {
  rank: number;
  rankLabel: string;
  university: string;
  kodeSatkers?: string[];
  utilizedLandCount: number;
  utilizedAreaM2: number;
  totalAssets: number;
};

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

type UniversityIssueData = {
  rank: number;
  rankLabel: string;
  university: string;
  kodeSatkers?: string[];
  landAssets: number;
  buildingAssets: number;
  normalAssets: number;
  problematicAssets: number;
  totalAssets: number;
  problemPercentage: number;
  healthPercentage: number;
  totalIssues: number;
  resolvedIssues: number;
  issueBreakdown: Array<{ label: string; count: number; progress: number; progressLabel: string }>;
  issueList: UniversityIssueItem[];
};

export function AdminUniversityCharts({
  assets,
  utilizations,
  issues,
}: {
  assets: Asset[];
  utilizations: Utilization[];
  issues: AssetIssue[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [displayLimit, setDisplayLimit] = useState<number>(5);
  const [issuePage, setIssuePage] = useState(1);
  const [expandedUniversity, setExpandedUniversity] = useState<string | null>(null);
  const [issueStatusFilter, setIssueStatusFilter] = useState<'all' | 'issues_only' | 'clean_only'>('all');
  const [issueSortBy, setIssueSortBy] = useState<'most_issues' | 'highest_health' | 'total_assets' | 'alphabetical'>('most_issues');
  const [detailFilter, setDetailFilter] = useState<'all' | 'unresolved' | 'resolved'>('all');

  // 1. Data Pemanfaatan Lahan per Universitas / LLDIKTI
  const allUtilizationData = useMemo<UniversityUtilizationData[]>(() => {
    const assetById = new Map(assets.map((a) => [a.id, a]));
    const activeUtilizations = utilizations.filter((u) => ['aktif', 'akan_berakhir'].includes(u.status));

    const uniMap = new Map<string, { count: number; area: number; totalAssets: number; kodeSatkers: Set<string> }>();

    for (const asset of assets) {
      const uni = getNormalizedUniversityKey(asset);
      if (!uniMap.has(uni)) {
        uniMap.set(uni, { count: 0, area: 0, totalAssets: 0, kodeSatkers: new Set() });
      }
      uniMap.get(uni)!.totalAssets += 1;
      if (asset.kode_satker) {
        uniMap.get(uni)!.kodeSatkers.add(asset.kode_satker);
      }
    }

    for (const util of activeUtilizations) {
      const asset = assetById.get(util.asset_id);
      if (!asset) continue;
      const uni = getNormalizedUniversityKey(asset);
      const record = uniMap.get(uni);
      if (record) {
        record.count += 1;
        record.area += Number(util.utilized_area_m2 || 0);
      }
    }

    return Array.from(uniMap.entries())
      .map(([university, data]) => ({
        university,
        kodeSatkers: Array.from(data.kodeSatkers),
        utilizedLandCount: data.count,
        utilizedAreaM2: data.area,
        totalAssets: data.totalAssets,
      }))
      .sort((a, b) => b.utilizedLandCount - a.utilizedLandCount || b.utilizedAreaM2 - a.utilizedAreaM2)
      .map((item, index) => ({
        ...item,
        rank: index + 1,
        rankLabel: `#${index + 1}`,
      }));
  }, [assets, utilizations]);

  // Filtered & Sliced Utilization Data
  const filteredUtilizationData = useMemo(() => {
    let result = allUtilizationData;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.university.toLowerCase().includes(query) ||
          item.kodeSatkers?.some((k: string) => k.toLowerCase().includes(query) || Boolean(extract6DigitKodeSatker(k)?.includes(query)))
      );
    }
    result = result.slice(0, displayLimit);
    return result;
  }, [allUtilizationData, searchQuery, displayLimit]);

  // 2. Data Aset Bermasalah vs Tidak Bermasalah per Universitas / LLDIKTI (dengan Persentase Progress Stage)
  const allIssueData = useMemo<UniversityIssueData[]>(() => {
    const assetPortfolio = assets.filter((asset) => asset.asset_type === 'land' || asset.asset_type === 'building');
    const unresolvedIssues = issues.filter((i) => i.status !== 'selesai');
    const problematicAssetIds = new Set(unresolvedIssues.map((i) => i.asset_id));
    const assetById = new Map(assetPortfolio.map((a) => [a.id, a]));

    const uniMap = new Map<string, {
      land: number;
      building: number;
      normal: number;
      problematic: number;
      totalIssues: number;
      resolvedIssues: number;
      totalStagePoints: number;
      issueCounts: Map<string, { count: number; totalStagePoints: number }>;
      issueList: UniversityIssueItem[];
      kodeSatkers: Set<string>;
    }>();

    for (const asset of assetPortfolio) {
      const uni = getNormalizedUniversityKey(asset);
      if (!uniMap.has(uni)) {
        uniMap.set(uni, {
          land: 0,
          building: 0,
          normal: 0,
          problematic: 0,
          totalIssues: 0,
          resolvedIssues: 0,
          totalStagePoints: 0,
          issueCounts: new Map(),
          issueList: [],
          kodeSatkers: new Set(),
        });
      }
      const record = uniMap.get(uni)!;
      if (asset.kode_satker) {
        record.kodeSatkers.add(asset.kode_satker);
      }
      record[asset.asset_type] += 1;
      if (problematicAssetIds.has(asset.id) || asset.has_active_issue) {
        record.problematic += 1;
      } else {
        record.normal += 1;
      }
    }

    for (const issue of issues) {
      const asset = assetById.get(issue.asset_id);
      if (!asset) continue;
      const uni = getNormalizedUniversityKey(asset);
      const record = uniMap.get(uni);
      if (record) {
        record.totalIssues += 1;
        const issueType = issue.issue_type || 'lainnya';
        const stage = getIssueStageProgress(issue.status);
        const currentIssueType = record.issueCounts.get(issueType) ?? { count: 0, totalStagePoints: 0 };
        record.issueCounts.set(issueType, {
          count: currentIssueType.count + 1,
          totalStagePoints: currentIssueType.totalStagePoints + stage.percentage,
        });
        record.totalStagePoints += stage.percentage;
        const isResolved = issue.status === 'selesai';
        if (isResolved) {
          record.resolvedIssues += 1;
        }

        record.issueList.push({
          id: issue.id,
          title: issue.issue_title || 'Permasalahan BMN',
          issueType,
          category: issue.kategori_kasus || getIssueTypeLabel(issueType),
          namaBarang: (issue.nama_barang as string | null) || asset.nama_barang || asset.asset_name || null,
          nup: issue.nup ? String(issue.nup) : (asset.nup ? String(asset.nup) : null),
          description: issue.description || null,
          status: issue.status || 'sedang_ditindaklanjuti',
          isResolved,
          progress: stage.percentage,
          stageLabel: stage.label,
        });
      }
    }

    return Array.from(uniMap.entries())
      .map(([university, data]) => {
        const total = data.normal + data.problematic;
        const problemPercentage = total > 0 ? Math.round((data.problematic / total) * 100) : 0;
        const healthPercentage = total > 0 ? Math.round((data.normal / total) * 100) : 100;
        return {
          university,
          kodeSatkers: Array.from(data.kodeSatkers),
          landAssets: data.land,
          buildingAssets: data.building,
          normalAssets: data.normal,
          problematicAssets: data.problematic,
          totalAssets: total,
          problemPercentage,
          healthPercentage,
          totalIssues: data.totalIssues,
          resolvedIssues: data.resolvedIssues,
          issueBreakdown: Array.from(data.issueCounts.entries())
            .map(([issueType, issueData]) => {
              const progress = Math.round(issueData.totalStagePoints / issueData.count);
              return {
                label: getIssueTypeLabel(issueType),
                count: issueData.count,
                progress,
                progressLabel: getStageLabelFromPercentage(progress),
              };
            })
            .sort((a, b) => b.count - a.count),
          issueList: data.issueList.sort((a, b) => {
            if (a.isResolved !== b.isResolved) {
              return a.isResolved ? 1 : -1;
            }
            return a.id - b.id;
          }),
        };
      })
      .sort((a, b) => b.problematicAssets - a.problematicAssets || b.totalAssets - a.totalAssets)
      .map((item, index) => ({
        ...item,
        rank: index + 1,
        rankLabel: `#${index + 1}`,
      }));
  }, [assets, issues]);

  // Filtered & Sorted Issue Data
  const filteredIssueData = useMemo(() => {
    let result = allIssueData;

    // Filter status
    if (issueStatusFilter === 'issues_only') {
      result = result.filter((item) => item.problematicAssets > 0);
    } else if (issueStatusFilter === 'clean_only') {
      result = result.filter((item) => item.problematicAssets === 0);
    }

    // Pencarian nama kampus atau kode satker
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.university.toLowerCase().includes(query) ||
          item.kodeSatkers?.some((k: string) => k.toLowerCase().includes(query) || Boolean(extract6DigitKodeSatker(k)?.includes(query)))
      );
    }

    // Pengurutan dinamis
    result = [...result].sort((a, b) => {
      if (issueSortBy === 'highest_health') {
        return b.healthPercentage - a.healthPercentage || a.problematicAssets - b.problematicAssets || b.totalAssets - a.totalAssets;
      }
      if (issueSortBy === 'total_assets') {
        return b.totalAssets - a.totalAssets || b.problematicAssets - a.problematicAssets;
      }
      if (issueSortBy === 'alphabetical') {
        return a.university.localeCompare(b.university);
      }
      // default: most_issues
      return b.problematicAssets - a.problematicAssets || b.totalAssets - a.totalAssets;
    });

    return result;
  }, [allIssueData, issueStatusFilter, searchQuery, issueSortBy]);

  const issuePageCount = Math.max(1, Math.ceil(filteredIssueData.length / displayLimit));
  const paginatedIssueData = useMemo(
    () => filteredIssueData.slice((issuePage - 1) * displayLimit, issuePage * displayLimit),
    [filteredIssueData, issuePage, displayLimit],
  );

  useEffect(() => {
    setIssuePage(1);
    setExpandedUniversity(null);
  }, [searchQuery, displayLimit, issueStatusFilter, issueSortBy]);

  useEffect(() => {
    setIssuePage((page) => Math.min(page, issuePageCount));
  }, [issuePageCount]);

  // Executive KPI summary stats
  const kpiStats = useMemo(() => {
    const totalCampuses = allIssueData.length;
    const campusesWithIssues = allIssueData.filter((u) => u.problematicAssets > 0).length;
    const cleanCampuses = totalCampuses - campusesWithIssues;
    const totalAssets = allIssueData.reduce((acc, u) => acc + u.totalAssets, 0);
    const totalProblematic = allIssueData.reduce((acc, u) => acc + u.problematicAssets, 0);
    const totalNormal = allIssueData.reduce((acc, u) => acc + u.normalAssets, 0);
    const overallHealthPercentage = totalAssets > 0 ? ((totalNormal / totalAssets) * 100).toFixed(1) : '100';
    const totalCases = allIssueData.reduce((acc, u) => acc + u.totalIssues, 0);
    const resolvedCases = allIssueData.reduce((acc, u) => acc + u.resolvedIssues, 0);
    const resolutionRate = totalCases > 0 ? Math.round((resolvedCases / totalCases) * 100) : 100;

    return {
      totalCampuses,
      campusesWithIssues,
      cleanCampuses,
      totalAssets,
      totalProblematic,
      totalNormal,
      overallHealthPercentage,
      totalCases,
      resolvedCases,
      resolutionRate,
    };
  }, [allIssueData]);

  return (
    <section className="mt-8 space-y-6" id="admin-university-analytics">
      {/* Header Title */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3.5 py-1 text-xs font-extrabold text-sky-700 border border-sky-200 shadow-xs mb-2">
            <School className="h-4 w-4 text-sky-600" /> Executive & Admin Dashboard Analytics
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Grafik & Analisis Permasalahan Aset
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Monitoring komparatif kesehatan portofolio aset, rasio sengketa/kerusakan, dan status penanganan per universitas / LLDIKTI.
          </p>
        </div>

        {/* Quick Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-50 px-3.5 py-2 text-rose-800 border border-rose-200 shadow-xs">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            {kpiStats.totalProblematic} Aset Bermasalah ({kpiStats.totalNormal} Normal)
          </span>
        </div>
      </div>



      {/* Interactive Controls Bar: Filter Pills, Search & Limit Selector */}
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Status Filter Pills */}
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setIssueStatusFilter('all')}
              className={`rounded-lg px-3 py-1.5 transition ${
                issueStatusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Kampus ({allIssueData.length})
            </button>
            <button
              type="button"
              onClick={() => setIssueStatusFilter('issues_only')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                issueStatusFilter === 'issues_only'
                  ? 'bg-rose-500 text-white shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-rose-600'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Ada Masalah ({kpiStats.campusesWithIssues})
            </button>
            <button
              type="button"
              onClick={() => setIssueStatusFilter('clean_only')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                issueStatusFilter === 'clean_only'
                  ? 'bg-emerald-600 text-white shadow-xs font-extrabold'
                  : 'text-slate-600 hover:text-emerald-700'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Bebas Masalah ({kpiStats.cleanCampuses})
            </button>
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-slate-500 hidden sm:inline">Urutkan:</span>
            <select
              value={issueSortBy}
              onChange={(e) => setIssueSortBy(e.target.value as any)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white cursor-pointer"
            >
              <option value="most_issues">Paling Banyak Masalah (Prioritas)</option>
              <option value="highest_health">Tingkat Kesehatan Tertinggi</option>
              <option value="total_assets">Total Portofolio Aset Terbesar</option>
              <option value="alphabetical">Nama Kampus (A - Z)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2 border-t border-slate-100">
          {/* Search Input Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari perguruan tinggi, Kode Satker (6 digit), atau Nama Satker..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-4 py-2 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            )}
          </div>

          {/* Pagination Page Size Selector */}
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Filter className="h-4 w-4 text-sky-600" />
            <span>Tampilkan:</span>
            <select
              value={displayLimit}
              onChange={(e) => setDisplayLimit(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white cursor-pointer"
            >
              <option value={5}>5 Kampus per Halaman</option>
              <option value={10}>10 Kampus per Halaman</option>
              <option value={20}>20 Kampus per Halaman</option>
              <option value={50}>50 Kampus per Halaman</option>
            </select>
            <span className="text-slate-400 font-medium">({filteredIssueData.length} kampus)</span>
          </div>
        </div>
      </div>

      {/* Grid Charts Container */}
      <div className="grid grid-cols-1 gap-8">
        {/* TABEL: Status Permasalahan Aset per Universitas / LLDIKTI */}
        <div className="flex flex-col rounded-3xl border border-sky-100 bg-white p-6 shadow-xl shadow-slate-200/40 transition-all">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 font-black shadow-xs">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <h3 className="text-base font-black text-slate-900">1. Status Permasalahan Aset per Universitas / LLDIKTI</h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 font-medium leading-relaxed">
                Tabel rincian komparatif aset normal vs bermasalah serta tingkat kepatuhan portofolio per perguruan tinggi / LLDIKTI.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700 whitespace-nowrap border border-slate-200">
                {filteredIssueData.length} Kampus Terdaftar
              </span>
            </div>
          </div>

          {/* Table: Flowbite Admin Standard */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 text-xs shadow-xs">
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Tabel Status & Kepatuhan Aset</span>
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  {filteredIssueData.length} Kampus
                </span>
              </div>
              <span className="text-[11px] font-medium text-slate-500">Klik nama kampus untuk melihat rincian kasus</span>
            </div>

            <table className="w-full min-w-[700px] text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px] font-extrabold tracking-wider bg-slate-100/60">
                  <th className="py-2.5 px-3 text-center w-12 rounded-l-lg">No (#)</th>
                  <th className="py-2.5 px-3 min-w-[240px]">Perguruan Tinggi</th>
                  <th className="py-2.5 px-3 text-center">Komposisi</th>
                  <th className="py-2.5 px-3 text-center">Aset Normal</th>
                  <th className="py-2.5 px-3 text-center">Aset Bermasalah</th>
                  <th className="py-2.5 px-3 min-w-[150px]">Tingkat Kesehatan</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-center w-16 rounded-r-lg">Rincian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 font-semibold text-slate-700">
                {filteredIssueData.length > 0 ? (
                  paginatedIssueData.map((item) => {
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
                              onClick={() => setExpandedUniversity((current) => (current === item.university ? null : item.university))}
                              className="group flex items-center gap-2.5 text-left w-full"
                            >
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-[11px] font-extrabold text-sky-800 group-hover:bg-sky-200 transition">
                                {initials}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-900 group-hover:text-sky-600 transition leading-snug line-clamp-1">
                                  {item.university}
                                </span>
                                <span className="text-[10px] text-slate-400 font-medium">Total: {item.totalAssets} Unit Portofolio</span>
                              </div>
                            </button>
                          </td>

                          {/* Land & Building Composition */}
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700 border border-amber-200/60" title="Aset Tanah">
                                🌾 {item.landAssets}
                              </span>
                              <span className="rounded-md bg-sky-50 px-2 py-0.5 text-sky-700 border border-sky-200/60" title="Aset Bangunan">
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

                          {/* Problematic Assets (Highlighted!) */}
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
                                <span className="text-slate-800 font-black">{item.healthPercentage}%</span>
                                <span className="text-[10px] text-slate-400 font-medium">{item.normalAssets}/{item.totalAssets} Sehat</span>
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
                              onClick={() => setExpandedUniversity((current) => (current === item.university ? null : item.university))}
                              className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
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
                                        <span className="font-extrabold text-emerald-700">{item.resolvedIssues} Kasus Selesai</span>
                                        &nbsp;dan&nbsp;
                                        <span className="font-extrabold text-amber-700">{item.totalIssues - item.resolvedIssues} Kasus Dalam Penanganan</span>
                                        {item.totalIssues > 0 && (
                                          <span className="text-slate-400 ml-1.5 font-medium">
                                            ({Math.round((item.resolvedIssues / item.totalIssues) * 100)}% Tuntas)
                                          </span>
                                        )}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Quick Filter Status Tabs */}
                                  <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 text-xs">
                                    <button
                                      type="button"
                                      onClick={() => setDetailFilter('all')}
                                      className={`px-3 py-1.5 rounded-lg font-bold transition ${
                                        detailFilter === 'all'
                                          ? 'bg-white text-slate-900 shadow-2xs'
                                          : 'text-slate-600 hover:text-slate-900'
                                      }`}
                                    >
                                      Semua ({item.totalIssues})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDetailFilter('unresolved')}
                                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                                        detailFilter === 'unresolved'
                                          ? 'bg-white text-amber-700 shadow-2xs'
                                          : 'text-slate-600 hover:text-amber-700'
                                      }`}
                                    >
                                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                                      Belum Selesai ({item.totalIssues - item.resolvedIssues})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDetailFilter('resolved')}
                                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                                        detailFilter === 'resolved'
                                          ? 'bg-white text-emerald-700 shadow-2xs'
                                          : 'text-slate-600 hover:text-emerald-700'
                                      }`}
                                    >
                                      <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                                      Selesai ({item.resolvedIssues})
                                    </button>
                                  </div>
                                </div>

                                {/* Ringkasan Kategori Singkat */}
                                {item.issueBreakdown.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                    <span className="text-[11px] font-bold text-slate-500">Kategori Kasus:</span>
                                    {item.issueBreakdown.map((cat) => (
                                      <span
                                        key={cat.label}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                                      >
                                        <span>{cat.label}:</span>
                                        <span className="text-slate-900 font-extrabold">{cat.count} kasus</span>
                                        <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded font-black border border-amber-200/50">
                                          {cat.progress}%
                                        </span>
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {/* Daftar Rincian Masing-Masing Kasus */}
                                {(() => {
                                  const visibleList = item.issueList.filter((iss) => {
                                    if (detailFilter === 'unresolved') return !iss.isResolved;
                                    if (detailFilter === 'resolved') return iss.isResolved;
                                    return true;
                                  });

                                  if (visibleList.length === 0) {
                                    return (
                                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
                                        Tidak ada kasus dengan filter yang dipilih.
                                      </div>
                                    );
                                  }

                                  return (
                                    <div className="grid gap-3 sm:grid-cols-2">
                                      {visibleList.map((iss) => (
                                        <div
                                          key={iss.id}
                                          className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs transition ${
                                            iss.isResolved
                                              ? 'border-emerald-200/90 bg-emerald-50/30 hover:bg-emerald-50/60'
                                              : 'border-slate-200/90 bg-slate-50/70 hover:bg-white hover:shadow-xs'
                                          }`}
                                        >
                                          {/* Card Top: ID, Kategori, NUP, Status Pill */}
                                          <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className="rounded-md bg-slate-200/90 px-2 py-0.5 text-[10px] font-black text-slate-700">
                                                #{iss.id}
                                              </span>
                                              <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                                                {iss.category}
                                              </span>
                                              {iss.nup && (
                                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200/60">
                                                  NUP {iss.nup}
                                                </span>
                                              )}
                                            </div>

                                            {iss.isResolved ? (
                                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 whitespace-nowrap">
                                                <CheckCircle className="h-3 w-3 text-emerald-600" />
                                                Selesai
                                              </span>
                                            ) : (
                                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800 whitespace-nowrap">
                                                <Clock className="h-3 w-3 text-amber-600" />
                                                Dalam Proses
                                              </span>
                                            )}
                                          </div>

                                          {/* Card Middle: Objek Aset / Judul & Keterangan */}
                                          <div className="mt-2.5 space-y-1">
                                            <div className="font-extrabold text-slate-800 text-[12px] leading-snug">
                                              {iss.namaBarang || iss.title}
                                            </div>
                                            {iss.description && (
                                              <p className="text-[11px] text-slate-500 line-clamp-2">
                                                {iss.description}
                                              </p>
                                            )}
                                          </div>

                                          {/* Card Bottom: 6-Tahap Progress Bar */}
                                          <div className="mt-3.5 flex flex-col gap-1.5 pt-2 border-t border-slate-200/60">
                                            <div className="flex items-center justify-between text-[11px]">
                                              <span className="text-slate-500 font-medium">Tahap Penanganan:</span>
                                              <span className={`font-black ${iss.isResolved ? 'text-emerald-700' : 'text-amber-700'}`}>
                                                {iss.progress}% ({iss.stageLabel})
                                              </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                                              <div
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                  iss.isResolved
                                                    ? 'bg-emerald-500'
                                                    : iss.progress >= 75
                                                    ? 'bg-sky-500'
                                                    : iss.progress >= 50
                                                    ? 'bg-amber-500'
                                                    : 'bg-rose-500'
                                                }`}
                                                style={{ width: `${iss.progress}%` }}
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  );
                                })()}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-400 italic">
                      Tidak ada data perguruan tinggi yang cocok dengan kriteria filter atau pencarian &quot;{searchQuery}&quot;
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Flowbite Pagination Controls */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200/80 pt-3 text-xs">
              <span className="text-slate-500 font-medium">
                Menampilkan <span className="font-extrabold text-slate-800">{(issuePage - 1) * displayLimit + 1}</span> sampai{' '}
                <span className="font-extrabold text-slate-800">
                  {Math.min(issuePage * displayLimit, filteredIssueData.length)}
                </span>{' '}
                dari <span className="font-extrabold text-slate-800">{filteredIssueData.length}</span> kampus
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIssuePage((page) => Math.max(1, page - 1))}
                  disabled={issuePage === 1}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 shadow-2xs"
                >
                  Sebelumnya
                </button>
                <span className="px-2 text-xs font-bold text-slate-600">
                  {issuePage} / {issuePageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setIssuePage((page) => Math.min(issuePageCount, page + 1))}
                  disabled={issuePage === issuePageCount}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 shadow-2xs"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
