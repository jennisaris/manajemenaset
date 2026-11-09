'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Landmark,
  Layers,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Asset, AssetIssue, BmnAssetItem, DashboardSummary } from '@/lib/types';

const nf = new Intl.NumberFormat('id-ID');

const colors = {
  sky: '#0284c7',
  blue: '#1d4ed8',
  emerald: '#059669',
  amber: '#d97706',
  rose: '#e11d48',
  slate: '#64748b',
  violet: '#7c3aed',
  primary: '#165DFF',
};

function ChartCard({
  title,
  subtitle,
  icon: Icon,
  badge,
  children,
}: {
  title: string;
  subtitle: string;
  icon: typeof BarChart3;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col rounded-3xl border border-sky-100/90 bg-white p-5 shadow-xs transition-all hover:shadow-md hover:border-sky-200">
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-black text-slate-900 truncate">{title}</h3>
            {badge && (
              <span className="rounded-full bg-sky-50 border border-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold text-[#165DFF]">
                {badge}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs font-semibold text-slate-500 line-clamp-1">{subtitle}</p>
        </div>
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-sky-50 text-[#165DFF] border border-sky-100">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="w-full flex-1 min-h-[210px]">{children}</div>
    </div>
  );
}

export function ExecutiveAnalytics({
  assets,
  summary,
  bmnItems: externalBmnItems,
}: {
  assets: Asset[];
  summary: DashboardSummary;
  utilizations?: any;
  issues?: AssetIssue[];
  disposals?: any;
  bmnItems?: {
    alat_angkutan: BmnAssetItem[];
    khusus_tik: BmnAssetItem[];
    non_tik: BmnAssetItem[];
  };
}) {
  type BmnConditionCategory = 'alat_angkutan' | 'khusus_tik' | 'non_tik';
  const [activeBmnCategory, setActiveBmnCategory] = useState<BmnConditionCategory>('alat_angkutan');
  const [bmnData, setBmnData] = useState<{
    alat_angkutan: BmnAssetItem[];
    khusus_tik: BmnAssetItem[];
    non_tik: BmnAssetItem[];
  }>({
    alat_angkutan: [],
    khusus_tik: [],
    non_tik: [],
  });

  useEffect(() => {
    if (externalBmnItems) return;
    let isActive = true;

    Promise.all(
      (['alat_angkutan', 'khusus_tik', 'non_tik'] as const).map(async (category) => {
        try {
          const response = await fetch(`/api/bmn/${category}`);
          if (!response.ok) return [category, []] as const;
          const payload = (await response.json()) as { data?: BmnAssetItem[] };
          return [category, Array.isArray(payload.data) ? payload.data : []] as const;
        } catch {
          return [category, []] as const;
        }
      })
    ).then((entries) => {
      if (!isActive) return;
      setBmnData(Object.fromEntries(entries) as typeof bmnData);
    });

    return () => {
      isActive = false;
    };
  }, [externalBmnItems]);

  const activeBmnData = externalBmnItems || bmnData;
  const bmnCounts = useMemo(
    () => ({
      alat_angkutan: activeBmnData.alat_angkutan.length,
      khusus_tik: activeBmnData.khusus_tik.length,
      non_tik: activeBmnData.non_tik.length,
    }),
    [activeBmnData]
  );

  const currentCategoryItems = activeBmnData[activeBmnCategory] || [];
  const currentCategoryStats = useMemo(() => {
    let baik = 0;
    let rusakRingan = 0;
    let rusakBerat = 0;

    currentCategoryItems.forEach((item) => {
      const raw = (item.kondisi || 'Baik').toLowerCase().trim();
      if (raw.includes('berat') || raw === 'rb') {
        rusakBerat++;
      } else if (raw.includes('ringan') || raw === 'rr') {
        rusakRingan++;
      } else {
        baik++;
      }
    });

    const total = currentCategoryItems.length || 1;
    return {
      baik,
      rusakRingan,
      rusakBerat,
      baikPct: Math.round((baik / total) * 100),
      rrPct: Math.round((rusakRingan / total) * 100),
      rbPct: Math.round((rusakBerat / total) * 100),
      total: currentCategoryItems.length,
    };
  }, [currentCategoryItems]);

  const categoryConditionData = [
    { label: 'Baik', value: currentCategoryStats.baik, pct: currentCategoryStats.baikPct, color: colors.emerald },
    { label: 'Rusak Ringan', value: currentCategoryStats.rusakRingan, pct: currentCategoryStats.rrPct, color: colors.amber },
    { label: 'Rusak Berat', value: currentCategoryStats.rusakBerat, pct: currentCategoryStats.rbPct, color: colors.rose },
  ];

  const categoryTabs: { key: BmnConditionCategory; label: string; icon: string; count: number }[] = [
    { key: 'alat_angkutan', label: 'Alat Angkut Bermotor', icon: '🚗', count: bmnCounts.alat_angkutan },
    { key: 'khusus_tik', label: 'Mesin Khusus TIK', icon: '💻', count: bmnCounts.khusus_tik },
    { key: 'non_tik', label: 'Mesin Peralatan Non TIK', icon: '⚙️', count: bmnCounts.non_tik },
  ];

  // Sub-Kategori BMN
  const landCount = assets.filter((asset) => asset.asset_type === 'land').length;
  const buildingCount = assets.filter((asset) => asset.asset_type === 'building').length;
  const assetCategoryData = [
    { label: 'Tanah/Bangunan', value: landCount + buildingCount, color: colors.emerald },
    { label: 'Alat Angkut', value: bmnCounts.alat_angkutan, color: colors.blue },
    { label: 'Khusus TIK', value: bmnCounts.khusus_tik, color: colors.violet },
    { label: 'Non TIK', value: bmnCounts.non_tik, color: colors.amber },
  ];

  // Akumulasi Luas
  const areaData = [
    { label: 'Luas Tanah', value: summary.total_land_area_m2, color: colors.emerald },
    { label: 'Luas Bangunan', value: summary.total_building_area_m2, color: colors.sky },
  ];

  return (
    <section className="mt-8 space-y-5" id="analytics">
      {/* DATA ASET PORTOFOLIO */}
      <div className="space-y-5">
        {/* Sub-Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900">
                  Data Portofolio Aset BMN
                </h3>
                <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-xs font-extrabold text-emerald-700">
                  Standar SIMAN & SAP DJKN
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Kondisi kelayakan teknis per kategori, sebaran sub-kategori, dan luas area.
              </p>
            </div>
          </div>
        </div>

        {/* 3 Main Portfolio Visualization Cards */}
        <div className="grid gap-5 md:grid-cols-3">
          {/* Card 1: Kondisi Fisik BMN Per Kategori */}
          <ChartCard
            title="Kondisi Fisik BMN"
            subtitle="Kategori kelayakan teknis per sub-kategori peralatan."
            icon={Activity}
          >
            <div className="flex flex-col h-full justify-between">
              {/* Category Tab Selector */}
              <div className="flex rounded-2xl bg-slate-100 p-1 mb-2">
                {categoryTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveBmnCategory(tab.key)}
                    className={`flex-1 py-1.5 px-2 text-center text-[11px] font-bold rounded-xl transition-all cursor-pointer ${
                      activeBmnCategory === tab.key
                        ? 'bg-white text-primary shadow-xs font-black'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{tab.icon} </span>
                    <span className="hidden sm:inline">{tab.label.replace('Mesin ', '')}</span>
                    <span className="sm:hidden">{tab.key === 'alat_angkutan' ? 'Angkut' : tab.key === 'khusus_tik' ? 'TIK' : 'Non-TIK'}</span>
                    <span className="ml-1 text-[10px] text-slate-400">({tab.count})</span>
                  </button>
                ))}
              </div>

              <div className="relative flex flex-col items-center">
                <div className="relative h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart>
                      <Pie
                        data={categoryConditionData}
                        dataKey="value"
                        nameKey="label"
                        innerRadius={46}
                        outerRadius={68}
                        paddingAngle={4}
                      >
                        {categoryConditionData.map((item) => (
                          <Cell key={item.label} fill={item.color} style={{ fill: item.color }} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${nf.format(Number(value))} NUP`} />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center Metric Display */}
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] font-extrabold text-emerald-600">Prima</span>
                    <span className="text-xl font-black text-slate-900">{currentCategoryStats.baikPct}%</span>
                    <span className="text-[10px] font-bold text-slate-500">{currentCategoryStats.total} NUP</span>
                  </div>
                </div>

                {/* Permanent Legend List with % */}
                <div className="mt-2 w-full space-y-1.5 border-t border-slate-100 pt-2.5">
                  {categoryConditionData.map((item) => (
                    <div key={item.label} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="font-bold text-slate-700">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-black text-slate-900">
                        <span>{nf.format(item.value)} NUP</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">
                          {item.pct}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ChartCard>

          {/* Card 2: Sebaran Sub-Kategori BMN */}
          <ChartCard
            title="Kelompok Sub-Kategori BMN"
            subtitle="Distribusi NUP aset fisik dan peralatan."
            icon={Landmark}
          >
            <div className="flex h-full flex-col justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={assetCategoryData} margin={{ top: 8, right: 8, left: -20, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0f2fe" />
                    <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#64748b' }} interval={0} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip formatter={(value) => `${nf.format(Number(value))} NUP`} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {assetCategoryData.map((item) => (
                        <Cell key={item.label} fill={item.color} stroke={item.color} style={{ fill: item.color }} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Bottom Summary Bar */}
              <div className="mt-2 border-t border-slate-100 pt-3">
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-1">
                    <span className="text-slate-500 font-semibold">Angkutan:</span>
                    <span className="font-black text-blue-600">{bmnCounts.alat_angkutan} NUP</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-1">
                    <span className="text-slate-500 font-semibold">TIK:</span>
                    <span className="font-black text-violet-600">{bmnCounts.khusus_tik} NUP</span>
                  </div>
                </div>
              </div>
            </div>
          </ChartCard>

          {/* Card 3: Akumulasi Luas Area (m²) */}
          <ChartCard
            title="Akumulasi Luas Area (m²)"
            subtitle="Perbandingan luas tanah vs bangunan."
            icon={Layers}
          >
            <div className="flex h-full flex-col justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={areaData} margin={{ top: 8, right: 8, left: -10, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0f2fe" />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <YAxis
                      tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`}
                      tick={{ fontSize: 10, fill: '#64748b' }}
                    />
                    <Tooltip formatter={(value) => `${nf.format(Number(value))} m²`} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {areaData.map((item) => (
                        <Cell key={item.label} fill={item.color} style={{ fill: item.color }} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Bottom Summary Bar */}
              <div className="mt-2 border-t border-slate-100 pt-3">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Tanah:
                    </span>
                    <span className="font-black text-slate-900">{nf.format(summary.total_land_area_m2)} m²</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-sky-500" />
                      Bangunan:
                    </span>
                    <span className="font-black text-slate-900">{nf.format(summary.total_building_area_m2)} m²</span>
                  </div>
                </div>
              </div>
            </div>
          </ChartCard>
        </div>
      </div>
    </section>
  );
}


