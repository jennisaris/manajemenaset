'use client';

import React, { useState, useMemo } from 'react';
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
import type { Asset, AssetIssue } from '@/lib/types';
import { getIssueStageInfo, ISSUE_STAGE_OPTIONS, type IssueStageConfig } from '@/lib/issue-stages';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';

// Format angka lokal Indonesia
const nf = new Intl.NumberFormat('id-ID');

export type SatkerType = 'BLU' | 'LLDIKTI' | 'PNBP' | 'PTNBH' | 'SATKER PUSAT';
export type IssueCategoryType = 'Administrasi' | 'Perkara Hukum' | 'Sengketa' | 'Sengketa Non Litigasi';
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

// Klasifikasi kategori kasus dari teks
export function classifyIssueCategory(title: string, type?: string): IssueCategoryType {
  const text = `${title} ${type || ''}`.toLowerCase();
  if (text.includes('perkara') || text.includes('gugatan') || text.includes('pengadilan') || text.includes('kasasi') || text.includes('hukum')) {
    return 'Perkara Hukum';
  }
  if (text.includes('non litigasi') || text.includes('mediasi') || text.includes('musyawarah')) {
    return 'Sengketa Non Litigasi';
  }
  if (text.includes('sengketa') || text.includes('ahli waris') || text.includes('okupasi') || text.includes('klaim')) {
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

  // Sinkronisasi dengan external university selector jika berubah
  React.useEffect(() => {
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
      const satkerName =
        iss.source_satker ||
        linkedAsset?.nama_satker ||
        linkedAsset?.campus_name ||
        'Satker Lainnya';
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
        title: iss.issue_title,
        category,
        periode,
        status,
        stageInfo,
        kodeSatker: linkedAsset?.kode_satker || null,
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
      result = result.filter((item) => item.satker.toLowerCase() === selectedSatker.toLowerCase());
    }
    return result;
  }, [rawItems, selectedCategory, selectedSatker]);

  // 1. KPI Counts murni database
  const totalSatkerCount = useMemo(() => {
    const set = new Set(filteredItems.map((item) => item.satker));
    return set.size;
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

  // 4. Kategori Kasus Data
  const kategoriKasusData = useMemo(() => {
    const counts: Record<IssueCategoryType, number> = {
      Administrasi: 0,
      'Perkara Hukum': 0,
      Sengketa: 0,
      'Sengketa Non Litigasi': 0,
    };
    filteredItems.forEach((item) => {
      if (counts[item.category] !== undefined) {
        counts[item.category]++;
      }
    });
    return [
      { name: 'Administrasi', count: counts.Administrasi, fill: '#16a34a' },
      { name: 'Perkara Hukum', count: counts['Perkara Hukum'], fill: '#dc2626' },
      { name: 'Sengketa', count: counts.Sengketa, fill: '#d97706' },
      { name: 'Sengketa Non Litigasi', count: counts['Sengketa Non Litigasi'], fill: '#0284c7' },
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

  // Slicer Kategori List Options (dengan count database)
  const categoryOptions = useMemo(() => {
    const counts: Record<string, number> = {
      Administrasi: 0,
      'Perkara Hukum': 0,
      Sengketa: 0,
      'Sengketa Non Litigasi': 0,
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
      { label: 'Sengketa Non Litigasi', count: counts['Sengketa Non Litigasi'] },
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

  return (
    <section className="mb-8 space-y-4" id="bmn-inventory-dashboard">
      {/* 1. Header Banner Resmi Kementerian */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-200 bg-linear-to-r from-sky-50 via-white to-blue-50/50 p-5 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight uppercase">
              DAFTAR PERMASALAHAN BMN
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
              Monitoring terpusat status sengketa, perkara hukum, dan administrasi BMN berdasarkan data riil database.
            </p>
          </div>

          {/* Status Badge & Reset Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold border shadow-2xs bg-emerald-50 text-emerald-800 border-emerald-200">
              <Database className="h-3.5 w-3.5 text-emerald-600" />
              Database Realtime: {rawItems.length} Kasus Terdata
            </span>

            {isFilterActive && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-700 border border-rose-200 hover:bg-rose-100 transition shadow-2xs cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            )}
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
            Seluruh data permasalahan lokal sebelumnya telah dibersihkan. Ketika tiket permasalahan baru diinput melalui menu Permasalahan atau diimpor ke database, visualisasi grafik dan slicer di bawah ini akan terisi secara otomatis dan real-time.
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
                Total Satker/Instansi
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
              Satker dengan kasus aktif di database
            </p>
          </div>

          {/* Card 2: Total Permasalahan */}
          <div className="flex flex-col justify-between rounded-2xl border border-sky-100 bg-white p-5 shadow-xs hover:border-sky-300 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                Total Permasalahan
              </span>
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="my-3">
              <div className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {nf.format(totalIssueCount)}
              </div>
            </div>
            <p className="text-[11px] font-semibold text-slate-500">
              Total tiket permasalahan tercatat
            </p>
          </div>
        </div>

        {/* Middle Column (5 Cols on lg): Bar Chart Jenis Satker/Instansi */}
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="grid h-7 w-7 place-items-center rounded-lg bg-sky-50 text-sky-700">
                <Layers className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">Jenis Satker/Instansi</h3>
            </div>
            <span className="text-xs font-bold text-slate-400">Total Kasus</span>
          </div>

          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={jenisSatkerData} margin={{ top: 20, right: 10, left: -15, bottom: 5 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#334155', fontSize: 11, fontWeight: 700 }}
                  interval={0}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  formatter={(val: any) => [`${nf.format(Number(val))} Kasus`, 'Jumlah Masalah']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    borderColor: '#cbd5e1',
                    fontSize: '12px',
                    fontWeight: 700,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={55}>
                  <LabelList dataKey="count" position="top" fill="#0f172a" fontSize={11} fontWeight={800} />
                  {jenisSatkerData.map((entry, index) => (
                    <Cell key={`jenis-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column (5 Cols on lg): Horizontal Bar Chart Periode Penyelesaian */}
        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="grid h-7 w-7 place-items-center rounded-lg bg-amber-50 text-amber-600">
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

      {/* 3. Bottom Row: Kategori Kasus Bar + Status Donut + 2 Slicers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Bottom Col 1 (3 Cols on lg): Bar Kategori Kasus */}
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
                  tick={{ fill: '#334155', fontSize: 9, fontWeight: 700 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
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
                  <LabelList dataKey="count" position="top" fill="#0f172a" fontSize={10} fontWeight={800} />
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

        {/* Bottom Col 3 (3 Cols on lg): Interactive Slicer Kategori Kasus */}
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
    </section>
  );
}
