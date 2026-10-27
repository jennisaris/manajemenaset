'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Building2,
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
import type { Asset, AssetIssue, DashboardSummary } from '@/lib/types';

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
}: {
  assets: Asset[];
  summary: DashboardSummary;
  utilizations?: any;
  issues?: AssetIssue[];
  disposals?: any;
}) {
  const [bmnCounts, setBmnCounts] = useState({ alat_angkutan: 0, khusus_tik: 0, non_tik: 0 });

  useEffect(() => {
    let isActive = true;

    Promise.all(
      (['alat_angkutan', 'khusus_tik', 'non_tik'] as const).map(async (category) => {
        const response = await fetch(`/api/bmn/${category}`);
        if (!response.ok) throw new Error(`Gagal memuat data ${category}`);
        const payload = (await response.json()) as { data?: unknown[] };
        return [category, Array.isArray(payload.data) ? payload.data.length : 0] as const;
      }),
    )
      .then((entries) => {
        if (!isActive) return;
        setBmnCounts(Object.fromEntries(entries) as typeof bmnCounts);
      })
      .catch(() => {
        // Safe fallback
      });

    return () => {
      isActive = false;
    };
  }, []);

  // 1. Kondisi Fisik Portofolio (Standar DJKN: Baik, Rusak Ringan, Rusak Berat)
  const conditionStats = useMemo(() => {
    let baik = 0;
    let rusakRingan = 0;
    let rusakBerat = 0;

    assets.forEach((a) => {
      const raw = (a.condition_status || a.kondisi || 'Baik').toLowerCase().trim();
      if (raw.includes('berat') || raw === 'rb') {
        rusakBerat++;
      } else if (raw.includes('ringan') || raw === 'rr') {
        rusakRingan++;
      } else {
        baik++;
      }
    });

    const total = assets.length || 1;
    return {
      baik,
      rusakRingan,
      rusakBerat,
      baikPct: Math.round((baik / total) * 100),
      rrPct: Math.round((rusakRingan / total) * 100),
      rbPct: Math.round((rusakBerat / total) * 100),
      total: assets.length,
    };
  }, [assets]);

  const conditionData = [
    { label: 'Baik', value: conditionStats.baik, pct: conditionStats.baikPct, color: colors.emerald },
    { label: 'Rusak Ringan', value: conditionStats.rusakRingan, pct: conditionStats.rrPct, color: colors.amber },
    { label: 'Rusak Berat', value: conditionStats.rusakBerat, pct: conditionStats.rbPct, color: colors.rose },
  ];

  // 2. Komposisi Fisik Aset (Tanah vs Bangunan)
  const landCount = assets.filter((asset) => asset.asset_type === 'land').length;
  const buildingCount = assets.filter((asset) => asset.asset_type === 'building').length;
  const totalPhysical = (landCount + buildingCount) || 1;
  const landPct = Math.round((landCount / totalPhysical) * 100);
  const buildingPct = Math.round((buildingCount / totalPhysical) * 100);

  const assetComposition = [
    { label: 'Tanah', value: landCount, pct: landPct, color: colors.emerald },
    { label: 'Bangunan', value: buildingCount, pct: buildingPct, color: colors.sky },
  ];

  // 3. Sub-Kategori BMN
  const assetCategoryData = [
    { label: 'Tanah/Bangunan', value: landCount + buildingCount, color: colors.emerald },
    { label: 'Alat Angkut', value: bmnCounts.alat_angkutan, color: colors.blue },
    { label: 'Khusus TIK', value: bmnCounts.khusus_tik, color: colors.violet },
    { label: 'Non TIK', value: bmnCounts.non_tik, color: colors.amber },
  ];

  // 4. Akumulasi Luas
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
                Komposisi fisik tanah vs bangunan, kondisi kelayakan teknis, sebaran sub-kategori, dan luas area.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Main Portfolio Visualization Cards (Langsung Fokus pada Analisis Grafis) */}
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Komposisi Fisik Aset */}
          <ChartCard
            title="Komposisi Fisik Aset"
            subtitle="Rasio unit tanah vs bangunan utama."
            icon={Building2}
            badge={`${totalPhysical} Unit`}
          >
            <div className="relative flex flex-col items-center">
              <div className="relative h-44 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={assetComposition}
                      dataKey="value"
                      nameKey="label"
                      innerRadius={50}
                      outerRadius={74}
                      paddingAngle={4}
                    >
                      {assetComposition.map((item) => (
                        <Cell key={item.label} fill={item.color} style={{ fill: item.color }} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${nf.format(Number(value))} Unit`} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center Metric Display */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Total</span>
                  <span className="text-xl font-black text-slate-900">{totalPhysical}</span>
                  <span className="text-[10px] font-bold text-slate-500">Unit</span>
                </div>
              </div>

              {/* Permanent Legend List with % */}
              <div className="mt-2 w-full space-y-1.5 border-t border-slate-100 pt-3">
                {assetComposition.map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="font-bold text-slate-700">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-black text-slate-900">
                      <span>{nf.format(item.value)} Unit</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">
                        {item.pct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Card 2: Kondisi Fisik Portofolio (Standar DJKN) */}
          <ChartCard
            title="Kondisi Fisik BMN"
            subtitle="Kategori kelayakan teknis standar Kemenkeu."
            icon={Activity}
            badge={`${conditionStats.baikPct}% Baik`}
          >
            <div className="relative flex flex-col items-center">
              <div className="relative h-44 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={conditionData}
                      dataKey="value"
                      nameKey="label"
                      innerRadius={50}
                      outerRadius={74}
                      paddingAngle={4}
                    >
                      {conditionData.map((item) => (
                        <Cell key={item.label} fill={item.color} style={{ fill: item.color }} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${nf.format(Number(value))} Unit`} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center Metric Display */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-extrabold text-emerald-600">Prima</span>
                  <span className="text-xl font-black text-slate-900">{conditionStats.baikPct}%</span>
                  <span className="text-[10px] font-bold text-slate-500">Baik (B)</span>
                </div>
              </div>

              {/* Permanent Legend List with % */}
              <div className="mt-2 w-full space-y-1.5 border-t border-slate-100 pt-3">
                {conditionData.map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="font-bold text-slate-700">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-black text-slate-900">
                      <span>{nf.format(item.value)} Unit</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">
                        {item.pct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ChartCard>

          {/* Card 3: Sebaran Sub-Kategori BMN */}
          <ChartCard
            title="Kelompok Sub-Kategori BMN"
            subtitle="Distribusi unit aset fisik dan peralatan."
            icon={Landmark}
            badge="4 Kategori"
          >
            <div className="flex h-full flex-col justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={assetCategoryData} margin={{ top: 8, right: 8, left: -20, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0f2fe" />
                    <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#64748b' }} interval={0} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip formatter={(value) => `${nf.format(Number(value))} Unit`} />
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
                    <span className="font-black text-blue-600">{bmnCounts.alat_angkutan}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-1">
                    <span className="text-slate-500 font-semibold">TIK:</span>
                    <span className="font-black text-violet-600">{bmnCounts.khusus_tik}</span>
                  </div>
                </div>
              </div>
            </div>
          </ChartCard>

          {/* Card 4: Akumulasi Luas Area (m²) */}
          <ChartCard
            title="Akumulasi Luas Area (m²)"
            subtitle="Perbandingan luas tanah vs bangunan."
            icon={Layers}
            badge="m² Fisik"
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
