'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Building2,
  AlertTriangle,
  Filter,
  ArrowUpDown,
  Search,
  RotateCcw,
  ShieldAlert,
  Calendar,
  CheckCircle2,
  Layers,
  Database,
  Inbox,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  FileText,
  Tag,
  Coins,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  LabelList,
} from 'recharts';
import * as XLSX from 'xlsx';
import type { Asset, AssetIssue } from '@/lib/types';
import { getIssueStageInfo, ISSUE_STAGE_OPTIONS, type IssueStageConfig } from '@/lib/issue-stages';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import { getOfficialSatker } from '@/lib/satker-data';

// Format angka lokal Indonesia
const nf = new Intl.NumberFormat('id-ID');

const formatRupiah = (num?: number | null) => {
  if (!num || isNaN(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
};

export type SatkerType = 'BLU' | 'LLDIKTI' | 'PNBP' | 'PTNBH' | 'SATKER PUSAT';
export type IssueCategoryType = 'Administrasi' | 'Perkara Hukum' | 'Sengketa';
export type PeriodeType = 'SMT II' | 'SMT I' | '2025' | 'Proses';
export type ResolutionStatus = 'Belum Selesai' | 'Proses' | 'Selesai';

export interface BmnInventoryItem {
  id: string | number;
  satker: string;
  satkerType: SatkerType;
  title: string;
  category: IssueCategoryType;
  periode: PeriodeType;
  status: ResolutionStatus;
  stageInfo: IssueStageConfig;
  nilaiEstimasi?: number;
  kodeSatker?: string | null;
  assetId?: number | null;
  assetName?: string | null;
  kodeBarang?: string | null;
  nup?: string | number | null;
  deskripsiMasalah?: string | null;
}

// Klasifikasi otomatis jenis Satker
export function classifySatkerType(name: string): SatkerType {
  const upper = (name || '').toUpperCase();
  if (upper.includes('LLDIKTI') || upper.includes('LEMBAGA LAYANAN')) return 'LLDIKTI';
  if (
    upper.includes('BIRO') ||
    upper.includes('PUSAT') ||
    upper.includes('SEKRETARIAT') ||
    upper.includes('DIKTISAINTEK') ||
    upper.includes('INSPEKTORAT')
  ) {
    return 'SATKER PUSAT';
  }

  const ptnbhKeywords = [
    'INDONESIA', 'AIRLANGGA', 'BOGOR', 'BRAWIDAYA', 'BRAWIJAYA', 'DIPONEGORO',
    'GADJAH MADA', 'HASANUDDIN', 'PADJADJARAN', 'PENDIDIKAN INDONESIA',
    'SEBELAS MARET', 'SUMATERA UTARA', 'SYIAH KUALA', 'TERBUKA', 'ANDALAS',
    'NEGERI MALANG', 'NEGERI PADANG', 'NEGERI SURABAYA', 'NEGERI YOGYAKARTA',
    'INSTITUT TEKNOLOGI BANDUNG', 'INSTITUT TEKNOLOGI SEPULUH NOPEMBER'
  ];
  if (ptnbhKeywords.some((k) => upper.includes(k) && (upper.includes('UNIVERSITAS') || upper.includes('INSTITUT')))) {
    return 'PTNBH';
  }

  const bluKeywords = [
    'RIAU', 'SRIWIJAYA', 'LAMPUNG', 'SULTAN AGENG', 'JAMBI', 'BENGKULU',
    'LAMBUNG MANGKURAT', 'TADULAKO', 'SAM RATULANGI', 'PATTIMURA', 'CENDERAWASIH',
    'UDAYANA', 'PENDIDIKAN GANESHA', 'PALANGKA RAYA', 'NEGERI SEMARANG',
    'POLITEKNIK ELEKTRONIKA NEGERI SURABAYA', 'POLITEKNIK NEGERI BANDUNG',
    'POLITEKNIK NEGERI SEMARANG', 'POLITEKNIK NEGERI MALANG', 'POLITEKNIK NEGERI MEDAN',
    'UNIVERSITAS TIDAR', 'UNIVERSITAS TRUNOJOYO'
  ];
  if (bluKeywords.some((k) => upper.includes(k))) {
    return 'BLU';
  }

  return 'PNBP';
}

// Klasifikasi kategori kasus dari teks (hanya 3 kategori resmi: Administrasi, Perkara Hukum, Sengketa)
export function classifyIssueCategory(title: string, type?: string): IssueCategoryType {
  const text = `${title} ${type || ''}`.toLowerCase();
  if (text.includes('perkara') || text.includes('gugatan') || text.includes('pengadilan') || text.includes('kasasi') || text.includes('hukum')) {
    return 'Perkara Hukum';
  }
  if (
    text.includes('sengketa') ||
    text.includes('ahli waris') ||
    text.includes('okupasi') ||
    text.includes('klaim') ||
    text.includes('non litigasi') ||
    text.includes('mediasi') ||
    text.includes('musyawarah')
  ) {
    return 'Sengketa';
  }
  return 'Administrasi';
}

export function BmnIssueInventoryDashboard({
  assets = [],
  issues = [],
  selectedUniversity = '',
  onSelectUniversity,
}: {
  assets?: Asset[];
  issues?: AssetIssue[];
  selectedUniversity?: string;
  onSelectUniversity?: (uni: string) => void;
}) {
  // Slicer States
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSatker, setSelectedSatker] = useState<string>(selectedUniversity || 'all');
  const [satkerSearch, setSatkerSearch] = useState<string>('');

  // Table States
  const [tableSearch, setTableSearch] = useState<string>('');
  const [tablePage, setTablePage] = useState<number>(1);
  const [tablePageSize, setTablePageSize] = useState<number>(10);
  const [expandedRowId, setExpandedRowId] = useState<string | number | null>(null);

  // Sinkronisasi dengan external university selector jika berubah
  useEffect(() => {
    if (selectedUniversity) {
      setSelectedSatker(selectedUniversity);
    }
  }, [selectedUniversity]);

  // Siapkan master items 100% murni dari database PostgreSQL (asset_issues)
  const rawItems = useMemo<BmnInventoryItem[]>(() => {
    if (!issues || issues.length === 0) {
      return [];
    }

    const assetMap = new Map<number, Asset>(assets.map((a) => [Number(a.id), a]));
    return issues.map((iss) => {
      const linkedAsset = iss.asset_id ? assetMap.get(Number(iss.asset_id)) : undefined;
      const officialSatker = getOfficialSatker(iss.source_kode_satker) || getOfficialSatker(linkedAsset?.kode_satker) || getOfficialSatker(iss.source_satker) || getOfficialSatker(linkedAsset?.nama_satker);
      const satkerName = officialSatker ? `[${officialSatker.kode_satker}] ${officialSatker.nama_satker}` : (iss.source_satker || linkedAsset?.nama_satker || linkedAsset?.campus_name || 'Satker Lainnya');
      const satkerType = (iss.jenis_satker as SatkerType) || classifySatkerType(satkerName);
      const category = (iss.kategori_kasus as IssueCategoryType) || classifyIssueCategory(iss.issue_title, iss.issue_type);

      // Periode mapping dari data riil issue
      let periode: PeriodeType = 'Proses';
      if (iss.status === 'selesai') {
        periode = '2025';
      } else if (iss.priority === 'tinggi' || iss.priority === 'mendesak') {
        periode = 'SMT I';
      } else if (iss.priority === 'sedang') {
        periode = 'SMT II';
      }

      // Status mapping
      let status: ResolutionStatus = 'Belum Selesai';
      const rawStatus = (iss.status || '').toLowerCase().trim();
      if (rawStatus === 'selesai') {
        status = 'Selesai';
      } else if (rawStatus === 'proses' || rawStatus === 'sedang_ditindaklanjuti' || rawStatus === 'identifikasi_masalah') {
        status = 'Proses';
      }

      const stageInfo = getIssueStageInfo(iss.status);

      return {
        id: iss.id,
        satker: satkerName,
        satkerType,
        title: iss.issue_title || 'Permasalahan BMN',
        category,
        periode,
        status,
        stageInfo,
        nilaiEstimasi: Number((iss as any).nilai_perolehan || linkedAsset?.nilai_perolehan || 0),
        kodeSatker: officialSatker?.kode_satker || extract6DigitKodeSatker(iss.source_kode_satker || linkedAsset?.kode_satker) || null,
        assetId: iss.asset_id ? Number(iss.asset_id) : null,
        assetName: linkedAsset?.nama_barang || linkedAsset?.asset_name || (iss.nama_barang as string) || 'Aset Terkait',
        kodeBarang: linkedAsset?.asset_code || linkedAsset?.kode_barang || null,
        nup: linkedAsset?.nup || iss.nup || null,
        deskripsiMasalah: iss.description || null,
      };
    });
  }, [issues, assets]);

  // Filter dinamis berdasarkan Slicer
  const filteredItems = useMemo(() => {
    let result = rawItems;
    if (selectedCategory !== 'all') {
      result = result.filter((item) => item.category === selectedCategory);
    }
    if (selectedSatker !== 'all') {
      const selectedCode6 = extract6DigitKodeSatker(selectedSatker);
      result = result.filter((item) => {
        if (item.satker.toLowerCase() === selectedSatker.toLowerCase()) return true;
        if (selectedCode6 && item.kodeSatker === selectedCode6) return true;
        if (item.satker.toLowerCase().includes(selectedSatker.toLowerCase()) || selectedSatker.toLowerCase().includes(item.satker.toLowerCase())) return true;
        return false;
      });
    }
    return result;
  }, [rawItems, selectedCategory, selectedSatker]);

  // 1. KPI Counts murni database
  const totalSatkerCount = useMemo(() => {
    const unique = new Set(filteredItems.map((i) => i.satker));
    return unique.size;
  }, [filteredItems]);

  const totalIssueCount = filteredItems.length;

  // 2. Jenis Satker / Instansi Data
  const jenisSatkerData = useMemo(() => {
    const counts: Record<SatkerType, number> = {
      BLU: 0,
      LLDIKTI: 0,
      PNBP: 0,
      PTNBH: 0,
      'SATKER PUSAT': 0,
    };
    filteredItems.forEach((item) => {
      if (counts[item.satkerType] !== undefined) {
        counts[item.satkerType]++;
      }
    });
    return [
      { name: 'BLU', count: counts.BLU, fill: '#0284c7' },
      { name: 'LLDIKTI', count: counts.LLDIKTI, fill: '#6366f1' },
      { name: 'PNBP', count: counts.PNBP, fill: '#0ea5e9' },
      { name: 'PTNBH', count: counts.PTNBH, fill: '#1d4ed8' },
      { name: 'SATKER PUSAT', count: counts['SATKER PUSAT'], fill: '#475569' },
    ];
  }, [filteredItems]);

  // 3. Periode Penyelesaian Data
  const periodeData = useMemo(() => {
    const counts: Record<PeriodeType, number> = {
      'SMT II': 0,
      'SMT I': 0,
      '2025': 0,
      Proses: 0,
    };
    filteredItems.forEach((item) => {
      if (counts[item.periode] !== undefined) {
        counts[item.periode]++;
      }
    });
    return [
      { name: 'SMT II', count: counts['SMT II'], fill: '#1e40af' },
      { name: 'SMT I', count: counts['SMT I'], fill: '#2563eb' },
      { name: '2025', count: counts['2025'], fill: '#3b82f6' },
      { name: 'Proses', count: counts.Proses, fill: '#f59e0b' },
    ];
  }, [filteredItems]);

  // 4. Kategori Kasus Data (Hanya 3 Kategori Resmi)
  const kategoriKasusData = useMemo(() => {
    const counts: Record<IssueCategoryType, number> = {
      Administrasi: 0,
      'Perkara Hukum': 0,
      Sengketa: 0,
    };
    filteredItems.forEach((item) => {
      if (counts[item.category] !== undefined) {
        counts[item.category]++;
      }
    });
    return [
      { name: 'Administrasi', count: counts.Administrasi, fill: '#16a34a' },
      { name: 'Perkara Hukum', count: counts['Perkara Hukum'], fill: '#dc2626' },
      { name: 'Sengketa', count: counts.Sengketa, fill: '#ea580c' },
    ];
  }, [filteredItems]);

  // 5. Status Penyelesaian Kasus Data (Pie/Donut)
  const statusPenyelesaianData = useMemo(() => {
    const counts: Record<ResolutionStatus, number> = {
      'Belum Selesai': 0,
      Proses: 0,
      Selesai: 0,
    };
    filteredItems.forEach((item) => {
      if (counts[item.status] !== undefined) {
        counts[item.status]++;
      }
    });
    return [
      { name: 'Belum Selesai', value: counts['Belum Selesai'], fill: '#64748b' },
      { name: 'Proses', value: counts.Proses, fill: '#f59e0b' },
      { name: 'Selesai', value: counts.Selesai, fill: '#10b981' },
    ].filter((item) => item.value > 0);
  }, [filteredItems]);

  // Slicer Kategori List Options (3 Kategori Resmi)
  const categoryOptions = useMemo(() => {
    const counts: Record<IssueCategoryType, number> = {
      Administrasi: 0,
      'Perkara Hukum': 0,
      Sengketa: 0,
    };
    rawItems.forEach((item) => {
      if (counts[item.category] !== undefined) {
        counts[item.category]++;
      }
    });
    return [
      { label: 'Administrasi', count: counts.Administrasi },
      { label: 'Perkara Hukum', count: counts['Perkara Hukum'] },
      { label: 'Sengketa', count: counts.Sengketa },
    ];
  }, [rawItems]);

  // Slicer Satker List Options (dari data riil database)
  const satkerOptions = useMemo(() => {
    const map = new Map<string, { count: number; kodeSatkers: Set<string> }>();
    rawItems.forEach((item) => {
      if (!map.has(item.satker)) {
        map.set(item.satker, { count: 0, kodeSatkers: new Set() });
      }
      const entry = map.get(item.satker)!;
      entry.count += 1;
      if (item.kodeSatker) {
        entry.kodeSatkers.add(item.kodeSatker);
      }
    });
    const list = Array.from(map.entries())
      .map(([name, data]) => ({ name, count: data.count, kodeSatkers: Array.from(data.kodeSatkers) }))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (satkerSearch.trim()) {
      const q = satkerSearch.toLowerCase().trim();
      return list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.kodeSatkers.some((k) => k.toLowerCase().includes(q) || Boolean(extract6DigitKodeSatker(k)?.includes(q)))
      );
    }
    return list;
  }, [rawItems, satkerSearch]);

  const handleSelectSatker = (name: string) => {
    const nextVal = selectedSatker === name ? 'all' : name;
    setSelectedSatker(nextVal);
    if (onSelectUniversity) {
      onSelectUniversity(nextVal === 'all' ? '' : nextVal);
    }
  };

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(selectedCategory === cat ? 'all' : cat);
  };

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSelectedSatker('all');
    setSatkerSearch('');
    if (onSelectUniversity) {
      onSelectUniversity('');
    }
  };

  const isFilterActive = selectedCategory !== 'all' || selectedSatker !== 'all';

  // --- TABEL DATA & PAGINASI ---
  // Reset table page jika slicer atau search berubah
  useEffect(() => {
    setTablePage(1);
  }, [selectedCategory, selectedSatker, tableSearch, tablePageSize]);

  const filteredTableItems = useMemo(() => {
    let result = filteredItems;
    if (tableSearch.trim()) {
      const q = tableSearch.toLowerCase().trim();
      result = result.filter((item) => {
        const code6 = extract6DigitKodeSatker(item.kodeSatker) || '';
        return (
          item.title.toLowerCase().includes(q) ||
          item.satker.toLowerCase().includes(q) ||
          (item.kodeSatker && item.kodeSatker.toLowerCase().includes(q)) ||
          code6.toLowerCase().includes(q) ||
          (item.assetName && item.assetName.toLowerCase().includes(q)) ||
          (item.kodeBarang && item.kodeBarang.toLowerCase().includes(q)) ||
          (item.nup && String(item.nup).toLowerCase().includes(q)) ||
          item.category.toLowerCase().includes(q) ||
          item.status.toLowerCase().includes(q) ||
          (item.stageInfo.shortLabel || item.stageInfo.fullTitle).toLowerCase().includes(q)
        );
      });
    }
    return result;
  }, [filteredItems, tableSearch]);

  const totalTableItems = filteredTableItems.length;
  const totalPages = Math.max(1, Math.ceil(totalTableItems / tablePageSize));
  const paginatedTableItems = useMemo(() => {
    const start = (tablePage - 1) * tablePageSize;
    return filteredTableItems.slice(start, start + tablePageSize);
  }, [filteredTableItems, tablePage, tablePageSize]);

  // Ekspor Excel
  const handleExportExcel = () => {
    const exportData = filteredTableItems.map((item, idx) => ({
      No: idx + 1,
      'Satker / Kampus': item.satker,
      'Kode Satker': extract6DigitKodeSatker(item.kodeSatker) || item.kodeSatker || '-',
      'Jenis Satker': item.satkerType,
      'Nama Barang / Aset Terkait': item.assetName || '-',
      'Kode Barang': item.kodeBarang || '-',
      NUP: item.nup || '-',
      'Nilai Perolehan': item.nilaiEstimasi ? formatRupiah(item.nilaiEstimasi) : 'Rp 0',
      'Uraian Permasalahan BMN': item.title,
      'Kategori Kasus': item.category,
      'Target Waktu': item.periode,
      'Tahapan Penyelesaian': item.stageInfo.displayLabel,
      'Progres (%)': `${item.stageInfo.cumulativePct}%`,
      'Status Penyelesaian': item.status,
      'Keterangan / Uraian Masalah': item.deskripsiMasalah || '-',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Permasalahan BMN');
    const filename = `Tabel_Permasalahan_BMN_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, filename);
  };

  const getCategoryBadge = (cat: IssueCategoryType) => {
    switch (cat) {
      case 'Administrasi':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Perkara Hukum':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Sengketa':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadge = (status: ResolutionStatus) => {
    switch (status) {
      case 'Selesai':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Proses':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <section className="mt-8 space-y-6" id="bmn-issues-inventory">
      {/* 1. Header & Title Banner */}
      <div className="rounded-3xl border border-sky-200 bg-gradient-to-br from-white via-sky-50/40 to-indigo-50/30 p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-100/80 px-3 py-1 text-xs font-black text-sky-800 border border-sky-200 mb-2">
              <Database className="h-3.5 w-3.5 text-sky-600" />
              Sistem Manajemen Inventarisasi BMN
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Dashboard Permasalahan BMN
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 font-medium">
              Monitoring komprehensif inventarisasi permasalahan BMN seluruh Satker, LLDIKTI, dan PTN di lingkungan Kemdiktisaintek.
            </p>
          </div>

          {/* Quick Filter Reset */}
          <div className="flex flex-wrap items-center gap-2">
            {isFilterActive && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition shadow-2xs cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Semua Filter
              </button>
            )}
            <span className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-700 border border-slate-200 shadow-2xs">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Update Real-time
            </span>
          </div>
        </div>

        {/* Active Filter Indicators */}
        {isFilterActive && (
          <div className="mt-3 flex flex-wrap items-center gap-2 pt-3 border-t border-sky-200/60 text-xs font-semibold">
            <span className="text-slate-500">Filter Aktif:</span>
            {selectedCategory !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-2.5 py-1 text-sky-800 font-bold">
                Kategori: {selectedCategory}
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="ml-1 text-sky-600 hover:text-sky-900 cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}
            {selectedSatker !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-100 px-2.5 py-1 text-indigo-800 font-bold">
                Satker: {selectedSatker}
                <button
                  type="button"
                  onClick={() => handleSelectSatker(selectedSatker)}
                  className="ml-1 text-indigo-600 hover:text-indigo-900 cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Empty State Notification if Database has 0 issues */}
      {rawItems.length === 0 && (
        <div className="rounded-2xl border border-dashed border-sky-300 bg-sky-50/50 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 mb-3">
            <Inbox className="h-6 w-6" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900">Belum Ada Data Permasalahan BMN di Database</h3>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-xl mx-auto">
            Ketika tiket permasalahan baru diinput melalui menu Permasalahan atau diimpor ke database, visualisasi grafik, slicer, dan tabel di bawah ini akan terisi secara otomatis dan real-time.
          </p>
        </div>
      )}

      {/* 2. Top Row: 2 Scorecards Kiri + Bar Jenis Satker + Bar Periode Penyelesaian */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column (2 Cols on lg): 2 Stacked KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 lg:col-span-2">
          {/* Card 1: Total Satker/Instansi */}
          <div className="flex flex-col justify-between rounded-2xl border border-sky-100 bg-white p-5 shadow-xs hover:border-sky-300 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                Total Satker
              </span>
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-sky-50 text-sky-700 border border-sky-100">
                <Building2 className="h-4 w-4" />
              </div>
            </div>
            <div className="my-3">
              <div className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {nf.format(totalSatkerCount)}
              </div>
            </div>
            <p className="text-[11px] font-semibold text-slate-500">
              Satker dengan kasus aktif
            </p>
          </div>

          {/* Card 2: Total Permasalahan */}
          <div className="flex flex-col justify-between rounded-2xl border border-sky-100 bg-white p-5 shadow-xs hover:border-sky-300 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                Permasalahan
              </span>
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-rose-50 text-rose-700 border border-rose-100">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="my-3">
              <div className="text-3xl sm:text-4xl font-black text-rose-600 tracking-tight">
                {nf.format(totalIssueCount)}
              </div>
            </div>
            <p className="text-[11px] font-semibold text-slate-500">
              Total kasus dalam filter
            </p>
          </div>
        </div>

        {/* Top Col 2 (5 Cols on lg): Bar Jenis Satker */}
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="grid h-7 w-7 place-items-center rounded-lg bg-sky-50 text-sky-600">
                <Building2 className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Jenis Satker / Instansi</h3>
            </div>
            <span className="text-xs font-bold text-slate-400">Total Kasus</span>
          </div>

          <div className="h-56 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={jenisSatkerData}
                margin={{ top: 10, right: 35, left: 25, bottom: 5 }}
              >
                <XAxis
                  type="number"
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: '#334155', fontSize: 11, fontWeight: 700 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(val: any) => [`${nf.format(Number(val))} Kasus`, 'Jumlah']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    borderColor: '#cbd5e1',
                    fontSize: '12px',
                    fontWeight: 700,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={28}>
                  <LabelList dataKey="count" position="right" fill="#0f172a" fontSize={11} fontWeight={800} />
                  {jenisSatkerData.map((entry, index) => (
                    <Cell key={`js-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Col 3 (5 Cols on lg): Bar Periode Penyelesaian */}
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                <Calendar className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Periode Penyelesaian</h3>
            </div>
            <span className="text-xs font-bold text-slate-400">Target Tindak Lanjut</span>
          </div>

          <div className="h-56 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={periodeData}
                margin={{ top: 10, right: 35, left: 15, bottom: 5 }}
              >
                <XAxis
                  type="number"
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: '#334155', fontSize: 11, fontWeight: 700 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(val: any) => [`${nf.format(Number(val))} Kasus`, 'Jumlah']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    borderColor: '#cbd5e1',
                    fontSize: '12px',
                    fontWeight: 700,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={28}>
                  <LabelList dataKey="count" position="right" fill="#0f172a" fontSize={11} fontWeight={800} />
                  {periodeData.map((entry, index) => (
                    <Cell key={`per-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Middle Row: Kategori Kasus Bar + Status Donut + 2 Slicers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Bottom Col 1 (3 Cols on lg): Bar Kategori Kasus (3 Kategori Resmi) */}
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs lg:col-span-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="grid h-7 w-7 place-items-center rounded-lg bg-rose-50 text-rose-600">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Kategori Kasus</h3>
            </div>
          </div>

          <div className="h-60 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kategoriKasusData} margin={{ top: 20, right: 10, left: -25, bottom: 25 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#334155', fontSize: 10, fontWeight: 700 }}
                  interval={0}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 9, fontWeight: 600 }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  formatter={(val: any) => [`${nf.format(Number(val))} Kasus`, 'Jumlah']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    borderColor: '#cbd5e1',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={40}>
                  <LabelList dataKey="count" position="top" fill="#0f172a" fontSize={11} fontWeight={800} />
                  {kategoriKasusData.map((entry, index) => (
                    <Cell key={`cat-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bottom Col 2 (3 Cols on lg): Status Penyelesaian Kasus Donut */}
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs lg:col-span-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Status Penyelesaian</h3>
            </div>
            {filteredItems.length > 0 && (
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
                Rata-rata: {Math.round(filteredItems.reduce((sum, item) => sum + item.stageInfo.cumulativePct, 0) / filteredItems.length)}%
              </span>
            )}
          </div>

          <div className="h-44 w-full">
            {statusPenyelesaianData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPenyelesaianData}
                    cx="50%"
                    cy="50%"
                    innerRadius={36}
                    outerRadius={68}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ value }) => `${nf.format(value)}`}
                  >
                    {statusPenyelesaianData.map((entry, index) => (
                      <Cell key={`pie-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`${nf.format(Number(val))} Kasus`, 'Status']}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      borderColor: '#cbd5e1',
                      fontSize: '11px',
                      fontWeight: 700,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 font-semibold">
                <span>Tidak ada kasus aktif</span>
              </div>
            )}
          </div>

          {/* Legend Items */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-100 text-[10px] font-bold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-slate-500" /> Belum Selesai (5-15%)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Proses Penanganan (35-95%)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Selesai Tuntas (100%)
            </span>
          </div>
        </div>

        {/* Bottom Col 3 (3 Cols on lg): Interactive Slicer Kategori Kasus (3 Kategori) */}
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs lg:col-span-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-sky-600" />
              <h3 className="text-sm font-extrabold text-slate-900">Slicer: Kategori</h3>
            </div>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-[10px] font-bold text-sky-600 hover:text-sky-800 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`w-full text-left rounded-xl px-3 py-2 text-xs font-bold transition flex items-center justify-between border ${
                selectedCategory === 'all'
                  ? 'bg-sky-50 border-sky-300 text-sky-900 shadow-2xs font-extrabold'
                  : 'border-slate-100 bg-slate-50/60 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>Semua Kategori</span>
              <span className="text-[10px] font-bold text-slate-400">({rawItems.length})</span>
            </button>

            {categoryOptions.map((cat) => {
              const isSelected = selectedCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => handleSelectCategory(cat.label)}
                  className={`w-full text-left rounded-xl px-3 py-2 text-xs transition flex items-center justify-between border ${
                    isSelected
                      ? 'bg-sky-500 text-white border-sky-600 shadow-2xs font-extrabold'
                      : 'border-slate-100 bg-white text-slate-700 hover:bg-slate-50 font-semibold'
                  }`}
                >
                  <span className="truncate">{cat.label}</span>
                  <span
                    className={`ml-2 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Col 4 (3 Cols on lg): Interactive Slicer Satker/Instansi */}
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs lg:col-span-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-sky-600" />
              <h3 className="text-sm font-extrabold text-slate-900">Slicer: Satker</h3>
            </div>
            {selectedSatker !== 'all' && (
              <button
                type="button"
                onClick={() => handleSelectSatker(selectedSatker)}
                className="text-[10px] font-bold text-sky-600 hover:text-sky-800 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Quick Search */}
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={satkerSearch}
              onChange={(e) => setSatkerSearch(e.target.value)}
              placeholder="Cari satker, Kode Satker (6 digit), atau kampus..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white transition"
            />
          </div>

          {/* Scrollable Satker List */}
          <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => handleSelectSatker('all')}
              className={`w-full text-left rounded-lg px-2.5 py-1.5 text-xs transition flex items-center justify-between border ${
                selectedSatker === 'all'
                  ? 'bg-sky-50 border-sky-300 text-sky-900 font-extrabold'
                  : 'border-transparent text-slate-600 hover:bg-slate-50 font-medium'
              }`}
            >
              <span className="truncate">Semua Satker ({rawItems.length})</span>
            </button>

            {satkerOptions.length > 0 ? (
              satkerOptions.map((s) => {
                const isSelected = selectedSatker.toLowerCase() === s.name.toLowerCase();
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => handleSelectSatker(s.name)}
                    className={`w-full text-left rounded-lg px-2.5 py-1.5 text-xs transition flex items-center justify-between border ${
                      isSelected
                        ? 'bg-sky-500 text-white border-sky-600 font-extrabold shadow-2xs'
                        : 'border-transparent text-slate-700 hover:bg-slate-50 font-semibold'
                    }`}
                  >
                    <span className="truncate">{s.name}</span>
                    <span
                      className={`ml-1.5 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {s.count}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="py-4 text-center text-xs text-slate-400">
                Tidak ada data satker bermasalah
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. TABEL ASET DAN PERMASALAHAN BMN (Flowbite Admin Design) */}
      <div className="rounded-3xl border border-sky-100 bg-white p-6 shadow-sm">
        {/* Table Controls Header */}
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-sky-50 text-sky-700 border border-sky-200">
                <FileText className="h-4 w-4" />
              </div>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Tabel Aset dan Permasalahan BMN
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500 font-medium">
              Daftar rincian kasus aktif hasil filter Slicer Satker dan Kategori. Menampilkan {totalTableItems} permasalahan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Table Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Cari aset, NUP, satker, temuan..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-100"
              />
              {tableSearch && (
                <button
                  type="button"
                  onClick={() => setTableSearch('')}
                  className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-700 cursor-pointer font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Page Size Selector */}
            <select
              value={tablePageSize}
              onChange={(e) => setTablePageSize(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
            >
              <option value={10}>10 Baris</option>
              <option value={25}>25 Baris</option>
              <option value={50}>50 Baris</option>
              <option value={100}>100 Baris</option>
            </select>

            {/* Export to Excel Button */}
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 transition cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Unduh Excel
            </button>
          </div>
        </div>

        {/* Responsive Table Container */}
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
                <th className="py-3 px-3 w-12 text-center">No</th>
                <th className="py-3 px-3 min-w-[200px]">Satker / Kampus</th>
                <th className="py-3 px-3 min-w-[220px]">Aset BMN Terkait</th>
                <th className="py-3 px-3 min-w-[240px]">Uraian Permasalahan</th>
                <th className="py-3 px-3 min-w-[160px]">Progres 6 Tahap</th>
                <th className="py-3 px-3 w-32 text-center">Status</th>
                <th className="py-3 px-3 w-16 text-center">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedTableItems.length > 0 ? (
                paginatedTableItems.map((item, idx) => {
                  const rowNumber = (tablePage - 1) * tablePageSize + idx + 1;
                  const isExpanded = expandedRowId === item.id;
                  const code6 = extract6DigitKodeSatker(item.kodeSatker) || item.kodeSatker || '-';

                  return (
                    <React.Fragment key={item.id}>
                      <tr className="hover:bg-sky-50/40 transition group">
                        <td className="py-3.5 px-3 text-center font-bold text-slate-400">
                          {rowNumber}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-extrabold text-slate-900 group-hover:text-sky-700 transition">
                            {item.satker}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                              Kode: {code6}
                            </span>
                            <span className="inline-flex items-center rounded-md bg-sky-50 border border-sky-200 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
                              {item.satkerType}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-800">
                            {item.assetName}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            {item.kodeBarang && (
                              <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px] text-slate-700">
                                {item.kodeBarang}
                              </span>
                            )}
                            {item.nup && (
                              <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-700">
                                NUP: {item.nup}
                              </span>
                            )}
                          </div>
                          {item.nilaiEstimasi && item.nilaiEstimasi > 0 && (
                            <div className="mt-1 text-[11px] font-extrabold text-emerald-700">
                              {formatRupiah(item.nilaiEstimasi)}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-semibold text-slate-800 line-clamp-2" title={item.title}>
                            {item.title}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-black ${getCategoryBadge(item.category)}`}>
                              {item.category}
                            </span>
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              Target: {item.periode}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                            <span className="text-slate-600 truncate max-w-[120px]" title={item.stageInfo.fullTitle}>
                              {item.stageInfo.shortLabel}
                            </span>
                            <span className="text-sky-700 font-extrabold">
                              {item.stageInfo.cumulativePct}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-sky-500 to-indigo-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${item.stageInfo.cumulativePct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-extrabold ${getStatusBadge(item.status)}`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => setExpandedRowId(isExpanded ? null : item.id)}
                            className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-slate-100 hover:bg-sky-100 text-slate-600 hover:text-sky-700 transition cursor-pointer"
                            title={isExpanded ? 'Tutup Rincian' : 'Buka Rincian'}
                          >
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                        </td>
                      </tr>

                      {/* Expandable Details Row */}
                      {isExpanded && (
                        <tr className="bg-sky-50/50">
                          <td colSpan={7} className="p-4 border-t border-b border-sky-100">
                            <div className="rounded-2xl border border-sky-200 bg-white p-4 space-y-3 shadow-2xs">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
                                  Rincian Lengkap Permasalahan BMN #{item.id}
                                </span>
                                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${getCategoryBadge(item.category)}`}>
                                  Kategori: {item.category}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                <div>
                                  <span className="font-bold text-slate-400 uppercase text-[10px]">Satker & Kode:</span>
                                  <p className="font-extrabold text-slate-800 mt-0.5">{item.satker}</p>
                                  <p className="text-slate-500 text-[11px] mt-0.5">Kode Satker: {item.kodeSatker || '-'}</p>
                                </div>
                                <div>
                                  <span className="font-bold text-slate-400 uppercase text-[10px]">Nama Aset Terkait:</span>
                                  <p className="font-extrabold text-slate-800 mt-0.5">{item.assetName}</p>
                                  <p className="text-slate-500 text-[11px] mt-0.5">Kode Barang: {item.kodeBarang || '-'} | NUP: {item.nup || '-'}</p>
                                </div>
                                <div>
                                  <span className="font-bold text-slate-400 uppercase text-[10px]">Nilai Perolehan Aset:</span>
                                  <p className="font-extrabold text-emerald-700 mt-0.5">{formatRupiah(item.nilaiEstimasi)}</p>
                                  <p className="text-slate-500 text-[11px] mt-0.5">Target: {item.periode}</p>
                                </div>
                              </div>

                              <div>
                                <span className="font-bold text-slate-400 uppercase text-[10px]">Deskripsi Kasus & Catatan Temuan:</span>
                                <div className="mt-1 p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 text-xs leading-relaxed">
                                  {item.deskripsiMasalah || item.title || 'Tidak ada uraian catatan tambahan.'}
                                </div>
                              </div>

                              <div className="pt-1">
                                <span className="font-bold text-slate-400 uppercase text-[10px]">Tahapan Penanganan Saat Ini:</span>
                                <div className="mt-1 flex items-center gap-2">
                                  <div className="h-6 w-6 rounded-full bg-sky-600 text-white font-black text-xs grid place-items-center">
                                    {item.stageInfo.stageNumber}
                                  </div>
                                  <span className="font-bold text-slate-800 text-xs">
                                    {item.stageInfo.displayLabel}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Inbox className="h-8 w-8 text-slate-300" />
                      <span className="font-semibold text-sm">Tidak ada data permasalahan yang cocok dengan filter</span>
                      <p className="text-xs text-slate-400 max-w-sm">
                        Coba ubah kata kunci pencarian atau reset Slicer Kategori & Satker.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer with Pagination */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600">
          <div>
            Menampilkan{' '}
            <span className="font-extrabold text-slate-900">
              {totalTableItems === 0 ? 0 : (tablePage - 1) * tablePageSize + 1}
            </span>{' '}
            sampai{' '}
            <span className="font-extrabold text-slate-900">
              {Math.min(tablePage * tablePageSize, totalTableItems)}
            </span>{' '}
            dari{' '}
            <span className="font-extrabold text-slate-900">{totalTableItems}</span> permasalahan BMN
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={tablePage <= 1}
              onClick={() => setTablePage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-2xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Sebelumnya
            </button>

            <span className="px-3 py-1 text-xs font-bold text-slate-500">
              Halaman <span className="font-extrabold text-slate-900">{tablePage}</span> dari{' '}
              <span className="font-extrabold text-slate-900">{totalPages}</span>
            </span>

            <button
              type="button"
              disabled={tablePage >= totalPages}
              onClick={() => setTablePage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shadow-2xs"
            >
              Berikutnya <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
