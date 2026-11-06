'use client';

import { BarChart3, Handshake, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatArea } from '@/lib/geo';

export type UniversityUtilizationData = {
  rank: number;
  rankLabel: string;
  university: string;
  kodeSatkers?: string[];
  utilizedLandCount: number;
  utilizedAreaM2: number;
  totalAssets: number;
};

type UniversityUtilizationSectionProps = {
  data: UniversityUtilizationData[];
  totalUniversities: number;
  displayLimit: number;
  onDisplayLimitChange: (limit: number) => void;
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

export function UniversityUtilizationSection({
  data,
  totalUniversities,
  displayLimit,
  onDisplayLimitChange,
  colors,
}: UniversityUtilizationSectionProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-black text-sky-700 mb-2">
            <Handshake className="h-4 w-4" /> Kerjasama & Utilisasi Aset
          </div>
          <h3 className="text-xl font-black text-slate-900">
            Peringkat Utilisasi Aset per Universitas / LLDIKTI
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Perbandingan jumlah persil tanah & luas area yang aktif dimitrakan dengan pihak ketiga
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Tampilkan:</span>
          <select
            value={displayLimit}
            onChange={(e) => onDisplayLimitChange(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value={5}>Top 5 Kampus</option>
            <option value={10}>Top 10 Kampus</option>
            <option value={20}>Top 20 Kampus</option>
            <option value={50}>Top 50 Kampus</option>
            <option value={100}>Semua Kampus</option>
          </select>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="py-12 text-center text-xs font-semibold text-slate-400">
          Tidak ada data utilisasi aset yang cocok dengan filter.
        </div>
      ) : (
        <>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal stroke="#f1f5f9" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  dataKey="university"
                  type="category"
                  tickFormatter={getShortUniversityName}
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1' }}
                  width={140}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload as UniversityUtilizationData;
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl text-xs">
                          <strong className="block text-slate-900 font-extrabold mb-1">
                            {item.university}
                          </strong>
                          <div className="space-y-1 text-slate-600">
                            <div className="flex justify-between gap-4">
                              <span>Peringkat:</span>
                              <strong className="text-sky-600">{item.rankLabel}</strong>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span>Aset Terutilisasi:</span>
                              <strong className="text-slate-900">
                                {item.utilizedLandCount} Unit
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span>Total Luas Utilisasi:</span>
                              <strong className="text-emerald-600">
                                {formatArea(item.utilizedAreaM2)}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-t border-slate-100 pt-1 mt-1 text-[11px]">
                              <span>Total Portofolio Aset:</span>
                              <span className="font-semibold text-slate-700">
                                {item.totalAssets} Unit
                              </span>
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
                  dataKey="utilizedLandCount"
                  name="Jumlah Aset Terutilisasi (Unit)"
                  fill={colors.sky}
                  radius={[0, 8, 8, 0]}
                  barSize={18}
                >
                  {data.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === 0 ? colors.emerald : index < 3 ? colors.sky : '#94a3b8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.slice(0, 3).map((item, index) => (
              <div
                key={item.university}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 shadow-2xs flex items-center justify-between"
              >
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Top {index + 1} Terbanyak
                  </span>
                  <strong className="text-sm font-extrabold text-slate-900 line-clamp-1 mt-0.5">
                    {item.university}
                  </strong>
                  <div className="mt-1 flex items-center gap-2 text-xs font-semibold">
                    <span className="text-sky-600">{item.utilizedLandCount} Unit</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-emerald-600">{formatArea(item.utilizedAreaM2)}</span>
                  </div>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-black text-sm ${
                    index === 0
                      ? 'bg-amber-100 text-amber-800'
                      : index === 1
                      ? 'bg-slate-200 text-slate-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  #{index + 1}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

