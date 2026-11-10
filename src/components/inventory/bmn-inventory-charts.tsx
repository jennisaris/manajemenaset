'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Building2 } from 'lucide-react';
import type { IssueCategoryType, PeriodeType, SatkerType } from '../bmn-issue-inventory-dashboard';

export type StatusPerKategoriItem = {
  category: IssueCategoryType;
  total: number;
  selesai: number;
  proses: number;
  selesaiPct: number;
  prosesPct: number;
};

export type JenisSatkerItem = {
  type: SatkerType;
  count: number;
  percentage: number;
  color: string;
};

export type KategoriKasusItem = {
  name: string;
  count: number;
  color: string;
};

export type PeriodePenyelesaianItem = {
  name: PeriodeType;
  count: number;
  percentage: number;
  color: string;
};

export type StatusDonutItem = {
  name: string;
  value: number;
  percentage: number;
  color: string;
};

const nf = new Intl.NumberFormat('id-ID');

// 1. Chart Kategori Kasus (Bar Vertikal dengan Count di Atas Bar) - Row 1 (h-[270px])
export function KategoriKasusChart({
  data,
  onCategoryClick,
}: {
  data: KategoriKasusItem[];
  onCategoryClick?: (category?: string) => void;
}) {
  return (
    <div className="h-[270px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-1">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
          Kategori Kasus
        </h3>
        <button
          type="button"
          onClick={() => onCategoryClick?.()}
          className="group inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-700 hover:bg-sky-100 hover:border-sky-300 transition cursor-pointer shadow-2xs"
          title="Klik untuk membuka pop-up 15 Jenis Pengelolaan BMN"
        >
          <span>15 Jenis Pengelolaan</span>
          <span className="text-sky-500 group-hover:translate-x-0.5 transition-transform">↗</span>
        </button>
      </div>
      <div className="h-44 w-full cursor-pointer">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 18, right: 10, left: -25, bottom: 5 }}
            onClick={(state: any) => {
              if (state && state.activePayload && state.activePayload.length > 0) {
                onCategoryClick?.(state.activePayload[0].payload.name);
              } else {
                onCategoryClick?.();
              }
            }}
          >
            <XAxis
              dataKey="name"
              tick={{ fill: '#334155', fontSize: 10, fontWeight: 700 }}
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
              formatter={(val: any) => [`${nf.format(Number(val))} Kasus (Klik untuk rincian)`, 'Jumlah']}
              contentStyle={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                borderColor: '#e2e8f0',
                fontSize: '11px',
                fontWeight: 700,
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              }}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={36}>
              <LabelList
                dataKey="count"
                position="top"
                fill="#0f172a"
                fontSize={11}
                fontWeight={800}
              />
              {data.map((entry, index) => (
                <Cell key={`cat-${index}`} fill={entry.color} cursor="pointer" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend & Interactive Click Hint */}
      <div
        onClick={() => onCategoryClick?.()}
        className="mt-1 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px] font-bold cursor-pointer hover:bg-slate-50/80 rounded-lg px-1 transition"
        title="Klik untuk membuka pop-up 15 Jenis Pengelolaan BMN"
      >
        <div className="flex items-center gap-2.5">
          {data.map((item) => (
            <span key={item.name} className="inline-flex items-center gap-1 text-slate-600">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
          ))}
        </div>
        <span className="text-[10px] font-extrabold text-sky-600 hover:underline">
          🔍 Pop-up Rincian
        </span>
      </div>
    </div>
  );
}

// 2. Chart Status per Kategori (Horizontal Stacked Bar) - Row 2 (h-[285px])
export function StatusPerKategoriChart({ data }: { data: StatusPerKategoriItem[] }) {
  return (
    <div className="h-[285px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-1">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
          Status per Kategori
        </h3>
        <div className="flex items-center gap-2 text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 text-amber-600">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Proses
          </span>
          <span className="inline-flex items-center gap-1 text-orange-600">
            <span className="h-2 w-2 rounded-full bg-orange-600" /> Selesai
          </span>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        {data.map((item) => (
          <div key={item.category} className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-700">
              <span>{item.category}</span>
              <span className="text-[10px] text-slate-400">Total: {item.total}</span>
            </div>
            <div className="h-6 w-full flex overflow-hidden rounded-lg bg-slate-100 text-[10px] font-black text-white">
              {item.proses > 0 && (
                <div
                  style={{ width: `${item.prosesPct}%` }}
                  className="bg-amber-500 flex items-center justify-center transition-all duration-300"
                  title={`Proses: ${item.proses} (${item.prosesPct}%)`}
                >
                  {item.proses} ({item.prosesPct}%)
                </div>
              )}
              {item.selesai > 0 && (
                <div
                  style={{ width: `${item.selesaiPct}%` }}
                  className="bg-orange-600 flex items-center justify-center transition-all duration-300"
                  title={`Selesai: ${item.selesai} (${item.selesaiPct}%)`}
                >
                  {item.selesai} ({item.selesaiPct}%)
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-center gap-4 border-t border-slate-100 pt-2 text-[10px] font-bold text-slate-500">
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Proses
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-orange-600" /> Selesai
        </span>
      </div>
    </div>
  );
}

// 3. Chart Jenis Satker/Instansi (Treemap Simetris & Menarik) - Row 1 (h-[270px])
export function JenisSatkerTreemap({ data }: { data: JenisSatkerItem[] }) {
  const getCount = (type: SatkerType) => data.find((d) => d.type === type)?.count || 0;
  const getPct = (type: SatkerType) => data.find((d) => d.type === type)?.percentage || 0;

  return (
    <div className="h-[270px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-1">
        <div className="flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5 text-blue-600" />
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Jenis Satker/Instansi
          </h3>
        </div>
        <span className="rounded-full bg-blue-50 border border-blue-100 px-2 py-0.5 text-[10px] font-extrabold text-blue-700">
          5 Pola Satker
        </span>
      </div>

      {/* Visual Treemap Canvas (h-44 Tetap & Presisi) */}
      <div className="h-44 w-full grid grid-cols-12 gap-1.5 rounded-xl overflow-hidden p-1.5 bg-slate-50 border border-slate-200/90">
        {/* Panel Kiri (7 cols = 58%): BLU Mayoritas Kasus */}
        <div className="relative overflow-hidden col-span-7 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-lg p-3 flex flex-col justify-between text-white shadow-xs group hover:shadow-md transition-all">
          <Building2 className="pointer-events-none absolute -right-2 -bottom-2 h-20 w-20 text-white/10 transition-transform group-hover:scale-110" />
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-black uppercase tracking-wider text-blue-100">BLU</span>
            <span className="rounded-full bg-white/20 backdrop-blur-xs px-2 py-0.5 text-[10px] font-black text-white shadow-2xs">
              {getPct('BLU')}% Kasus
            </span>
          </div>
          <div className="relative z-10">
            <span className="text-3xl font-black block leading-none text-white tracking-tight">
              {getCount('BLU')}
            </span>
            <span className="text-[10px] text-blue-200 font-bold mt-0.5 block">
              Pola Badan Layanan Umum
            </span>
          </div>
        </div>

        {/* Panel Kanan (5 cols = 42%): Grid Terpadu Simetris */}
        <div className="col-span-5 flex flex-col justify-between gap-1.5 h-full">
          {/* Baris Atas: PNBP */}
          <div className="h-[48%] bg-gradient-to-r from-slate-600 to-slate-700 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-white shadow-2xs hover:brightness-105 transition-all">
            <div>
              <span className="text-[11px] font-black block uppercase tracking-wider">PNBP</span>
              <span className="text-[9px] text-slate-300 font-medium">{getPct('PNBP')}% Kasus</span>
            </div>
            <span className="text-xl font-black text-white">{getCount('PNBP')}</span>
          </div>

          {/* Baris Bawah: 3 Blok Side-by-Side (LLDIKTI, PTNBH, SATKER PUSAT) */}
          <div className="h-[48%] grid grid-cols-3 gap-1">
            <div className="bg-gradient-to-b from-orange-500 to-orange-600 rounded-lg p-1.5 flex flex-col items-center justify-between text-white shadow-2xs hover:brightness-105 transition-all text-center">
              <span className="text-[10px] font-black uppercase text-orange-100 tracking-wider truncate w-full" title="LLDIKTI">
                LLDIKTI
              </span>
              <span className="text-lg sm:text-xl font-black text-white leading-none my-0.5 tracking-tight">
                {getCount('LLDIKTI')}
              </span>
              <span className="text-[9px] font-black text-orange-100 bg-black/20 px-1.5 py-0.5 rounded-full leading-none">
                {getPct('LLDIKTI')}%
              </span>
            </div>
            <div className="bg-gradient-to-b from-amber-500 to-amber-600 rounded-lg p-1.5 flex flex-col items-center justify-between text-white shadow-2xs hover:brightness-105 transition-all text-center">
              <span className="text-[10px] font-black uppercase text-amber-100 tracking-wider truncate w-full" title="PTNBH">
                PTNBH
              </span>
              <span className="text-lg sm:text-xl font-black text-white leading-none my-0.5 tracking-tight">
                {getCount('PTNBH')}
              </span>
              <span className="text-[9px] font-black text-amber-100 bg-black/20 px-1.5 py-0.5 rounded-full leading-none">
                {getPct('PTNBH')}%
              </span>
            </div>
            <div className="bg-gradient-to-b from-sky-500 to-sky-600 rounded-lg p-1.5 flex flex-col items-center justify-between text-white shadow-2xs hover:brightness-105 transition-all text-center">
              <span className="text-[10px] font-black uppercase text-sky-100 tracking-wider truncate w-full" title="Satker Pusat">
                PUSAT
              </span>
              <span className="text-lg sm:text-xl font-black text-white leading-none my-0.5 tracking-tight">
                {getCount('SATKER PUSAT')}
              </span>
              <span className="text-[9px] font-black text-sky-100 bg-black/20 px-1.5 py-0.5 rounded-full leading-none">
                {getPct('SATKER PUSAT')}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info: Mini Badge Summary Terpadu */}
      <div className="mt-1 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[10px] font-semibold text-slate-500">
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
          <span>BLU ({getCount('BLU')})</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
          <span>PNBP ({getCount('PNBP')})</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
          <span>LLDIKTI ({getCount('LLDIKTI')})</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          <span>PTNBH ({getCount('PTNBH')})</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          <span>Pusat ({getCount('SATKER PUSAT')})</span>
        </div>
      </div>
    </div>
  );
}

// 4. Chart Periode Penyelesaian (Horizontal Bar Chart) - Row 2 (h-[285px])
export function PeriodePenyelesaianChart({ data }: { data: PeriodePenyelesaianItem[] }) {
  return (
    <div className="h-[285px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-1">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
          Periode Penyelesaian
        </h3>
        <span className="text-[10px] font-bold text-slate-400">Target Warkah</span>
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 5, right: 40, left: 15, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
            <XAxis
              type="number"
              domain={[0, 350]}
              ticks={[0, 50, 100, 150, 200, 250, 300, 350]}
              tick={{ fill: '#64748b', fontSize: 9, fontWeight: 600 }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: '#334155', fontSize: 10, fontWeight: 700 }}
              tickLine={false}
              axisLine={false}
              width={55}
            />
            <Tooltip
              formatter={(val: any) => [`${nf.format(Number(val))} Kasus`, 'Jumlah']}
              contentStyle={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                borderColor: '#e2e8f0',
                fontSize: '11px',
                fontWeight: 700,
              }}
            />
            <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={22}>
              <LabelList
                dataKey="count"
                position="right"
                formatter={(val: any) => {
                  const item = data.find((d) => d.count === val);
                  return `${val} (${item?.percentage || 0}%)`;
                }}
                fill="#0f172a"
                fontSize={10}
                fontWeight={800}
              />
              {data.map((entry, index) => (
                <Cell key={`period-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 text-center text-[10px] text-slate-400 font-bold">
        Distribusi Target SMT I, SMT II, 2025, dan Dalam Proses
      </div>
    </div>
  );
}

// 5. Chart Status Permasalahan (Donut Chart) - Row 1 (h-[270px])
export function StatusPermasalahanDonut({ data }: { data: StatusDonutItem[] }) {
  return (
    <div className="h-[270px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-1">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
          Status Permasalahan
        </h3>
        <span className="text-[10px] font-bold text-slate-400">Rasio</span>
      </div>

      <div className="relative h-40 w-full flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={36}
              outerRadius={56}
              paddingAngle={3}
              label={(entry: any) =>
                `${entry.payload?.percentage ?? Math.round((entry.percent || 0) * 100)}%`
              }
              labelLine={false}
            >
              {data.map((entry, index) => (
                <Cell key={`donut-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(val: any) => [`${nf.format(Number(val))} Kasus`, 'Jumlah']}
              contentStyle={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                borderColor: '#e2e8f0',
                fontSize: '11px',
                fontWeight: 700,
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-1 flex items-center justify-center gap-4 border-t border-slate-100 pt-2 text-[10px] font-bold">
        {data.map((item) => (
          <span key={item.name} className="inline-flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
            {item.name} ({item.percentage}%)
          </span>
        ))}
      </div>
    </div>
  );
}
