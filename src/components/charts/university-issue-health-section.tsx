'use client';

import { AlertTriangle, CheckCircle2, Layers, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export type UniversityIssueData = {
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
  issueBreakdown: Array<{
    label: string;
    count: number;
    progress: number;
    progressLabel: string;
  }>;
  issueList: Array<{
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
  }>;
};

type UniversityIssueHealthSectionProps = {
  data: UniversityIssueData[];
  totalAssets: number;
  totalNormal: number;
  totalProblematic: number;
  totalIssuesCount: number;
  colors: {
    emerald: string;
    emeraldDark: string;
    sky: string;
    rose: string;
    amber: string;
    slate: string;
  };
};

function getShortUniversityName(fullName: string): string {
  const clean = fullName.replace(/^\[\d+\]\s*/, '').trim();
  if (clean.length > 20) {
    return clean.slice(0, 18) + '…';
  }
  return clean;
}

export function UniversityIssueHealthSection({
  data,
  totalAssets,
  totalNormal,
  totalProblematic,
  totalIssuesCount,
  colors,
}: UniversityIssueHealthSectionProps) {
  return (
    <div className="space-y-6">
      {/* KPI Cards Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Total Portofolio
            </span>
            <strong className="text-2xl font-black text-slate-900 mt-1 block">
              {totalAssets.toLocaleString('id-ID')} Unit
            </strong>
            <span className="text-[11px] text-slate-400">Tanah & Bangunan PTN/LLDIKTI</span>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600 shrink-0">
            <Layers className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Aset Bersih (Bebas Isu)
            </span>
            <strong className="text-2xl font-black text-emerald-600 mt-1 block">
              {totalNormal.toLocaleString('id-ID')} Unit
            </strong>
            <span className="text-[11px] text-emerald-700 font-semibold">
              {totalAssets > 0 ? Math.round((totalNormal / totalAssets) * 100) : 0}% Kondisi Sehat
            </span>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Aset Bermasalah
            </span>
            <strong className="text-2xl font-black text-rose-600 mt-1 block">
              {totalProblematic.toLocaleString('id-ID')} Unit
            </strong>
            <span className="text-[11px] text-rose-700 font-semibold">
              {totalAssets > 0 ? Math.round((totalProblematic / totalAssets) * 100) : 0}% Perlu
              Penanganan
            </span>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600 shrink-0">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              Total Permasalahan DIM
            </span>
            <strong className="text-2xl font-black text-amber-600 mt-1 block">
              {totalIssuesCount.toLocaleString('id-ID')} Kasus
            </strong>
            <span className="text-[11px] text-slate-400">Tercatat di SIMAN Kemdiktisaintek</span>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shrink-0">
            <ShieldAlert className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Main Bar Chart: Normal vs Bermasalah */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 px-3 py-1 text-xs font-black text-rose-700 mb-2">
              <ShieldAlert className="h-4 w-4" /> Mitigasi Risiko & Tata Kelola
            </div>
            <h3 className="text-xl font-black text-slate-900">
              Distribusi Aset Normal vs Bermasalah per Perguruan Tinggi
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Monitoring tingkat kepatuhan dan rasio kesehatan portofolio aset BMN
            </p>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.slice(0, 10)}
              margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="university"
                tickFormatter={getShortUniversityName}
                tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload as UniversityIssueData;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl text-xs">
                        <strong className="block text-slate-900 font-extrabold mb-1">
                          {item.university}
                        </strong>
                        <div className="space-y-1 text-slate-600">
                          <div className="flex justify-between gap-4">
                            <span>Aset Normal:</span>
                            <strong className="text-emerald-600">{item.normalAssets} Unit</strong>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span>Aset Bermasalah:</span>
                            <strong className="text-rose-600">
                              {item.problematicAssets} Unit
                            </strong>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span>Tingkat Kesehatan:</span>
                            <strong className="text-slate-900">{item.healthPercentage}%</strong>
                          </div>
                          <div className="flex justify-between gap-4 border-t border-slate-100 pt-1 mt-1 text-[11px]">
                            <span>Total Kasus DIM:</span>
                            <strong className="text-amber-600">{item.totalIssues} Kasus</strong>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend
                verticalAlign="top"
                align="right"
                wrapperStyle={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 700 }}
              />
              <Bar
                dataKey="normalAssets"
                name="Aset Normal (Unit)"
                stackId="a"
                fill={colors.emerald}
                radius={[0, 0, 0, 0]}
                barSize={24}
              />
              <Bar
                dataKey="problematicAssets"
                name="Aset Bermasalah (Unit)"
                stackId="a"
                fill={colors.rose}
                radius={[6, 6, 0, 0]}
                barSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
