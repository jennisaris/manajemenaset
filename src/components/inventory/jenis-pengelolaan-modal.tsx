'use client';

import { useMemo, useState, useEffect } from 'react';
import {
  X,
  Layers,
  Search,
  Filter,
  BarChart3,
  TrendingUp,
  Landmark,
  ShieldAlert,
  FileCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  LabelList,
} from 'recharts';
import type { BmnInventoryItem, IssueCategoryType } from '../bmn-issue-inventory-dashboard';

export type JenisPengelolaanModalProps = {
  isOpen: boolean;
  onClose: () => void;
  items: BmnInventoryItem[];
  initialCategory?: string;
  activeSatkerFilter?: string;
};

// 15 Kategori Resmi Jenis Pengelolaan
const KNOWN_15_JENIS_PENGELOLAAN: string[] = [
  'Penetapan Status Penggunaan',
  'Pengamanan Administrasi',
  'Pengamanan Hukum',
  'Alih Status Penggunaan',
  'Pengamanan Fisik',
  'Koreksi Pencatatan',
  'Hibah',
  'Pengawasan dan Pengendalian',
  'Pemindahtanganan Penjualan',
  'Pemusnahan / Disposal',
  'Pinjam Pakai',
  'Penggunaan Sementara',
  'Konstruksi Dalam Pengerjaan',
  'Tukar Menukar',
  'Sewa',
];

const PALETTE_COLORS: string[] = [
  '#0284c7', // Sky-600
  '#0d9488', // Teal-600
  '#16a34a', // Green-600
  '#ca8a04', // Yellow-600
  '#ea580c', // Orange-600
  '#e11d48', // Rose-600
  '#9333ea', // Purple-600
  '#4f46e5', // Indigo-600
  '#2563eb', // Blue-600
  '#0891b2', // Cyan-600
  '#059669', // Emerald-600
  '#d97706', // Amber-600
  '#db2777', // Pink-600
  '#7c3aed', // Violet-600
  '#64748b', // Slate-500
];

const nf = new Intl.NumberFormat('id-ID');

function normalizeJenisPengelolaanName(raw?: string | null): string {
  if (!raw || !raw.trim()) return 'Lainnya / Belum Terpetakan';
  const val = raw.trim();
  const lower = val.toLowerCase();
  if (lower.includes('pemusnahan')) {
    return 'Pemusnahan / Disposal';
  }
  const canonical = KNOWN_15_JENIS_PENGELOLAAN.find(
    (item) => item.toLowerCase() === lower
  );
  return canonical ?? val;
}

export function JenisPengelolaanModal({
  isOpen,
  onClose,
  items,
  initialCategory = 'all',
  activeSatkerFilter,
}: JenisPengelolaanModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sinkronisasi kategori saat modal dibuka
  useEffect(() => {
    if (isOpen) {
      setSelectedCategory(initialCategory || 'all');
      setSearchQuery('');
    }
  }, [isOpen, initialCategory]);

  // Keyboard shortcut Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Filter items berdasarkan kategori terpilih
  const scopedItems = useMemo(() => {
    if (selectedCategory === 'all') return items;
    return items.filter((i) => i.category === selectedCategory);
  }, [items, selectedCategory]);

  // Agregasi 15 Jenis Pengelolaan
  const aggregatedData = useMemo(() => {
    const countsMap = new Map<string, number>();

    // Inisialisasi 15 kategori agar selalu memiliki slot
    KNOWN_15_JENIS_PENGELOLAAN.forEach((name) => {
      countsMap.set(name, 0);
    });

    let unmappedCount = 0;

    scopedItems.forEach((item) => {
      const cleanName = normalizeJenisPengelolaanName(item.jenisPengelolaan);
      if (countsMap.has(cleanName)) {
        countsMap.set(cleanName, (countsMap.get(cleanName) || 0) + 1);
      } else {
        unmappedCount++;
      }
    });

    // Urutkan 15 kategori berdasarkan jumlah kasus terbesar
    const list = KNOWN_15_JENIS_PENGELOLAAN.map((name, idx) => {
      const count = countsMap.get(name) || 0;
      return {
        name,
        count,
        color: PALETTE_COLORS[idx % PALETTE_COLORS.length],
      };
    }).sort((a, b) => b.count - a.count);

    const total15Count = list.reduce((acc, curr) => acc + curr.count, 0);

    const dataWithPct = list.map((item) => ({
      ...item,
      percentage: total15Count > 0 ? Math.round((item.count / total15Count) * 100) : 0,
      displayName: item.name,
      fullName: item.name,
    }));

    return {
      list: dataWithPct,
      total15Count,
      unmappedCount,
      totalScoped: scopedItems.length,
    };
  }, [scopedItems]);

  // Filter data untuk grafik berdasarkan pencarian
  const chartData = useMemo(() => {
    if (!searchQuery.trim()) return aggregatedData.list;
    const q = searchQuery.toLowerCase().trim();
    return aggregatedData.list.filter((item) => item.fullName.toLowerCase().includes(q));
  }, [aggregatedData.list, searchQuery]);

  if (!isOpen) return null;

  const categoryCounts = {
    all: items.length,
    Administrasi: items.filter((i) => i.category === 'Administrasi').length,
    'Perkara Hukum': items.filter((i) => i.category === 'Perkara Hukum').length,
    Sengketa: items.filter((i) => i.category === 'Sengketa').length,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-6 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-4xl max-h-[92vh] rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4.5">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-sky-100 text-sky-700 border border-sky-200 shadow-xs">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  Rincian 15 Jenis Pengelolaan BMN
                </h3>
                <span className="hidden sm:inline-flex items-center rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-700">
                  Basis Data Terverifikasi
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Sebaran jumlah kasus terdaftar pada 15 kategori resmi jenis pengelolaan BMN
                {activeSatkerFilter && activeSatkerFilter !== 'all' && (
                  <span className="ml-1 text-sky-700 font-bold">
                    • {activeSatkerFilter}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer shadow-2xs"
            aria-label="Tutup Modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Toolbar: Category Filter Tabs & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 bg-white px-6 py-3">
          {/* Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua Kategori ({categoryCounts.all})
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('Administrasi')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                selectedCategory === 'Administrasi'
                  ? 'bg-lime-600 text-white shadow-xs'
                  : 'bg-lime-50 text-lime-700 border border-lime-200 hover:bg-lime-100'
              }`}
            >
              Administrasi ({categoryCounts.Administrasi})
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('Perkara Hukum')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                selectedCategory === 'Perkara Hukum'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
              }`}
            >
              Perkara Hukum ({categoryCounts['Perkara Hukum']})
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('Sengketa')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                selectedCategory === 'Sengketa'
                  ? 'bg-cyan-600 text-white shadow-xs'
                  : 'bg-cyan-50 text-cyan-700 border border-cyan-200 hover:bg-cyan-100'
              }`}
            >
              Sengketa ({categoryCounts.Sengketa})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari jenis pengelolaan..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {/* Summary Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-3">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Jenis Terdaftar
              </span>
              <span className="mt-1 block text-lg font-black text-slate-900">
                15 Kelompok
              </span>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-3">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-sky-700">
                Kasus Terpetakan
              </span>
              <span className="mt-1 block text-lg font-black text-sky-900">
                {nf.format(aggregatedData.total15Count)} Kasus
              </span>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                Kategori Terpilih
              </span>
              <span className="mt-1 block text-lg font-black text-emerald-900 truncate">
                {selectedCategory === 'all' ? 'Semua Kasus' : selectedCategory}
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-3">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Belum Terpetakan
              </span>
              <span className="mt-1 block text-lg font-black text-slate-600">
                {nf.format(aggregatedData.unmappedCount)} Kasus
              </span>
            </div>
          </div>

          {/* Horizontal Bar Chart Container */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-sky-600" />
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Grafik Batang Jumlah Kasus per Jenis Pengelolaan
                </h4>
              </div>
              <span className="text-[11px] font-bold text-slate-500">
                Menampilkan {chartData.length} dari 15 Kategori
              </span>
            </div>

            {chartData.length === 0 ? (
              <div className="py-12 text-center text-xs font-semibold text-slate-400">
                Tidak ada data jenis pengelolaan yang cocok dengan pencarian &quot;{searchQuery}&quot;.
              </div>
            ) : (
              <div className="w-full" style={{ height: Math.max(380, chartData.length * 30) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={chartData}
                    margin={{ top: 8, right: 75, left: 10, bottom: 5 }}
                  >
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="displayName"
                      width={220}
                      interval={0}
                      tick={{ fontSize: 11, fontWeight: 700, fill: '#1e293b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val: any) => [`${nf.format(Number(val))} Kasus`, 'Jumlah']}
                      labelFormatter={(label: any, payload: any) => {
                        const full = payload?.[0]?.payload?.fullName || label;
                        return full;
                      }}
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderRadius: '12px',
                        borderColor: '#e2e8f0',
                        fontSize: '11px',
                        fontWeight: 700,
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      }}
                    />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={20}>
                      <LabelList
                        dataKey="count"
                        position="right"
                        fill="#0f172a"
                        fontSize={11}
                        fontWeight={800}
                        formatter={(val: any) => `${nf.format(Number(val))} Kasus`}
                      />
                      {chartData.map((entry) => (
                        <Cell key={`bar-${entry.name}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Quick Data Grid (Semua 15 Kategori) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-700">
              Daftar Rincian Angka 15 Jenis Pengelolaan
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {aggregatedData.list.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs shadow-2xs hover:border-sky-300 transition"
                >
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] font-black text-slate-500">
                      {idx + 1}
                    </span>
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span
                      className="font-bold text-slate-800 truncate"
                      title={item.fullName}
                    >
                      {item.fullName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-900">
                      {nf.format(item.count)}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      ({item.percentage}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
          <span className="text-[11px] font-medium text-slate-500">
            Tekan <kbd className="rounded bg-white border border-slate-200 px-1 py-0.5 text-[10px] font-bold text-slate-600">Esc</kbd> atau klik di luar untuk menutup
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

