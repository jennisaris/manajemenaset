'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IssueCategoryType, SatkerType } from '../bmn-issue-inventory-dashboard';

type StatusPerKategori = {
  category: IssueCategoryType;
  total: number;
  selesai: number;
  proses: number;
  selesaiPct: number;
  prosesPct: number;
};

type JenisSatkerCount = {
  type: SatkerType;
  count: number;
  percentage: number;
};

type KategoriKasusCount = {
  name: string;
  value: number;
  color: string;
};

type BmnInventoryChartsProps = {
  statusPerKategoriData: StatusPerKategori[];
  jenisSatkerData: JenisSatkerCount[];
  kategoriKasusData: KategoriKasusCount[];
};

export function BmnInventoryCharts({
  statusPerKategoriData,
  jenisSatkerData,
  kategoriKasusData,
}: BmnInventoryChartsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Status Penyelesaian per Kategori */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h4 className="text-base font-black text-slate-900 mb-1">
          Status Penyelesaian per Kategori Kasus
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          Perbandingan proporsi tuntas (Selesai) vs dalam penanganan (Proses)
        </p>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={statusPerKategoriData}
              margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="category"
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
                    const item = payload[0].payload as StatusPerKategori;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xl text-xs">
                        <strong className="block text-slate-900 font-extrabold mb-1">
                          {item.category}
                        </strong>
                        <div className="space-y-1 text-slate-600">
                          <div className="flex justify-between gap-4">
                            <span>Total Kasus:</span>
                            <strong className="text-slate-900">{item.total}</strong>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span>Selesai:</span>
                            <strong className="text-emerald-600">
                              {item.selesai} ({item.selesaiPct}%)
                            </strong>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span>Dalam Proses:</span>
                            <strong className="text-amber-600">
                              {item.proses} ({item.prosesPct}%)
                            </strong>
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
                wrapperStyle={{ paddingBottom: '8px', fontSize: '11px', fontWeight: 700 }}
              />
              <Bar
                dataKey="selesai"
                name="Selesai"
                stackId="a"
                fill="#10b981"
                radius={[0, 0, 0, 0]}
                barSize={28}
              />
              <Bar
                dataKey="proses"
                name="Dalam Proses"
                stackId="a"
                fill="#f59e0b"
                radius={[6, 6, 0, 0]}
                barSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Distribusi Kasus per Jenis Satker */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h4 className="text-base font-black text-slate-900 mb-1">
          Distribusi Kasus per Pola Pengelolaan Satker
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          Pemetaan permasalahan berdasarkan status PTNBH, BLU, PNBP, LLDIKTI, dan Pusat
        </p>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={jenisSatkerData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 30, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal stroke="#f1f5f9" />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis
                dataKey="type"
                type="category"
                tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
                width={90}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload as JenisSatkerCount;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xl text-xs">
                        <strong className="block text-slate-900 font-extrabold mb-1">
                          {item.type}
                        </strong>
                        <div className="text-slate-600">
                          Jumlah Kasus: <strong className="text-sky-600">{item.count}</strong> (
                          {item.percentage}%)
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="count" name="Jumlah Kasus" fill="#0284c7" radius={[0, 8, 8, 0]} barSize={16}>
                {jenisSatkerData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={
                      entry.type === 'PTNBH'
                        ? '#e11d48'
                        : entry.type === 'BLU'
                        ? '#0284c7'
                        : entry.type === 'PNBP'
                        ? '#10b981'
                        : '#64748b'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

