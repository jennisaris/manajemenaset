'use client';

import { useEffect, useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import type { Asset, AssetIssue } from '@/lib/types';
import { getIssueStageInfo, type IssueStageConfig } from '@/lib/issue-stages';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import { getOfficialSatker } from '@/lib/satker-data';

import { BmnInventoryStats } from '@/components/inventory/bmn-inventory-stats';
import { BmnInventoryFilter } from '@/components/inventory/bmn-inventory-filter';
import {
  KategoriKasusChart,
  StatusPerKategoriChart,
  JenisSatkerTreemap,
  PeriodePenyelesaianChart,
  StatusPermasalahanDonut,
} from '@/components/inventory/bmn-inventory-charts';
import { BmnInventoryTable } from '@/components/inventory/bmn-inventory-table';
import { JenisPengelolaanModal } from '@/components/inventory/jenis-pengelolaan-modal';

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
  jenisPengelolaan?: string | null;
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
    'INDONESIA',
    'AIRLANGGA',
    'BOGOR',
    'BRAWIDAYA',
    'BRAWIJAYA',
    'DIPONEGORO',
    'GADJAH MADA',
    'HASANUDDIN',
    'PADJADJARAN',
    'PENDIDIKAN INDONESIA',
    'SEBELAS MARET',
    'SUMATERA UTARA',
    'SYIAH KUALA',
    'TERBUKA',
    'ANDALAS',
    'NEGERI MALANG',
    'NEGERI PADANG',
    'NEGERI SURABAYA',
    'NEGERI YOGYAKARTA',
    'INSTITUT TEKNOLOGI BANDUNG',
    'INSTITUT TEKNOLOGI SEPULUH NOPEMBER',
  ];
  if (
    ptnbhKeywords.some(
      (k) => upper.includes(k) && (upper.includes('UNIVERSITAS') || upper.includes('INSTITUT'))
    )
  ) {
    return 'PTNBH';
  }

  const bluKeywords = [
    'RIAU',
    'SRIWIJAYA',
    'LAMPUNG',
    'SULTAN AGENG',
    'JAMBI',
    'BENGKULU',
    'LAMBUNG MANGKURAT',
    'TADULAKO',
    'SAM RATULANGI',
    'PATTIMURA',
    'CENDERAWASIH',
    'UDAYANA',
    'PENDIDIKAN GANESHA',
    'PALANGKA RAYA',
    'NEGERI SEMARANG',
    'POLITEKNIK ELEKTRONIKA NEGERI SURABAYA',
    'POLITEKNIK NEGERI BANDUNG',
    'POLITEKNIK NEGERI SEMARANG',
    'POLITEKNIK NEGERI MALANG',
    'POLITEKNIK NEGERI MEDAN',
    'UNIVERSITAS TIDAR',
    'UNIVERSITAS TRUNOJOYO',
  ];
  if (
    bluKeywords.some(
      (k) =>
        upper.includes(k) &&
        (upper.includes('UNIVERSITAS') ||
          upper.includes('POLITEKNIK') ||
          upper.includes('INSTITUT'))
    )
  ) {
    return 'BLU';
  }

  return 'PNBP';
}

// Klasifikasi 3 Kategori Resmi
export function classifyIssueCategory(
  title?: string | null,
  rawType?: string | null
): IssueCategoryType {
  const text = `${title || ''} ${rawType || ''}`.toLowerCase();
  if (
    text.includes('perkara') ||
    text.includes('hukum') ||
    text.includes('sidang') ||
    text.includes('putusan') ||
    text.includes('pengadilan') ||
    text.includes('kasasi') ||
    text.includes('banding')
  ) {
    return 'Perkara Hukum';
  }
  if (
    text.includes('sengketa') ||
    text.includes('klaim') ||
    text.includes('pendudukan') ||
    text.includes('dikuasai') ||
    text.includes('konflik') ||
    text.includes('patok')
  ) {
    return 'Sengketa';
  }
  return 'Administrasi';
}

type BmnIssueInventoryDashboardProps = {
  assets: Asset[];
  issues: AssetIssue[];
  selectedUniversity?: string | null;
  onSelectUniversity?: (uni: string) => void;
};

export function BmnIssueInventoryDashboard({
  assets,
  issues,
  selectedUniversity,
  onSelectUniversity,
}: BmnIssueInventoryDashboardProps) {
  // Slicers & Filters State
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSatker, setSelectedSatker] = useState<string>('all');
  const [satkerSearch, setSatkerSearch] = useState<string>('');

  // Table State
  const [tableSearch, setTableSearch] = useState<string>('');
  const [tablePage, setTablePage] = useState<number>(1);
  const [tablePageSize, setTablePageSize] = useState<number>(10);
  const [expandedRowId, setExpandedRowId] = useState<string | number | null>(null);

  // Modal 15 Jenis Pengelolaan State
  const [isJenisPengelolaanModalOpen, setIsJenisPengelolaanModalOpen] = useState<boolean>(false);
  const [jenisPengelolaanInitialCategory, setJenisPengelolaanInitialCategory] = useState<string>('all');

  // Sync dengan filter universitas luar
  useEffect(() => {
    if (selectedUniversity) {
      setSelectedSatker(selectedUniversity);
    }
  }, [selectedUniversity]);

  // Transformasi & Normalisasi Data
  const rawItems = useMemo<BmnInventoryItem[]>(() => {
    const assetMap = new Map<number, Asset>(assets.map((a) => [Number(a.id), a]));
    return issues.map((iss) => {
      const linkedAsset = iss.asset_id ? assetMap.get(Number(iss.asset_id)) : undefined;
      const officialSatker =
        getOfficialSatker(iss.source_kode_satker) ||
        getOfficialSatker(linkedAsset?.kode_satker) ||
        getOfficialSatker(iss.source_satker) ||
        getOfficialSatker(linkedAsset?.nama_satker);
      const satkerName = officialSatker
        ? `[${officialSatker.kode_satker}] ${officialSatker.nama_satker}`
        : iss.source_satker ||
          linkedAsset?.nama_satker ||
          linkedAsset?.campus_name ||
          'Satker Lainnya';
      const satkerType =
        (iss.jenis_satker as SatkerType) || classifySatkerType(satkerName);
      const category =
        (iss.kategori_kasus as IssueCategoryType) ||
        classifyIssueCategory(iss.issue_title, iss.issue_type);

      let periode: PeriodeType = 'Proses';
      const rawPeriode = String(
        (iss as any).periode || iss.source_data?.Periode || ''
      )
        .trim()
        .toUpperCase();
      if (rawPeriode === '2025') {
        periode = '2025';
      } else if (rawPeriode === 'SMT I' || rawPeriode === 'SMT 1') {
        periode = 'SMT I';
      } else if (rawPeriode === 'SMT II' || rawPeriode === 'SMT 2') {
        periode = 'SMT II';
      } else {
        periode = 'Proses';
      }

      const isSelesai = periode === '2025' || periode === 'SMT I' || periode === 'SMT II';
      const status: ResolutionStatus = isSelesai ? 'Selesai' : 'Proses';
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
        nilaiEstimasi: Number(
          (iss as any).nilai_perolehan || linkedAsset?.nilai_perolehan || 0
        ),
        kodeSatker:
          officialSatker?.kode_satker ||
          extract6DigitKodeSatker(iss.source_kode_satker || linkedAsset?.kode_satker) ||
          null,
        assetId: iss.asset_id ? Number(iss.asset_id) : null,
        assetName:
          linkedAsset?.nama_barang ||
          linkedAsset?.asset_name ||
          (iss.nama_barang as string) ||
          'Aset Terkait',
        kodeBarang: linkedAsset?.asset_code || linkedAsset?.kode_barang || null,
        nup: linkedAsset?.nup || iss.nup || null,
        deskripsiMasalah: iss.description || null,
        jenisPengelolaan:
          iss.jenis_pengelolaan ||
          (iss.source_data as any)?.['Jenis Pengelolaan'] ||
          null,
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
        if (
          item.satker.toLowerCase().includes(selectedSatker.toLowerCase()) ||
          selectedSatker.toLowerCase().includes(item.satker.toLowerCase())
        )
          return true;
        return false;
      });
    }
    return result;
  }, [rawItems, selectedCategory, selectedSatker]);

  // 1. KPI Counts
  const totalSatkerCount = useMemo(() => {
    const unique = new Set(filteredItems.map((i) => i.satker));
    return unique.size;
  }, [filteredItems]);

  const totalIssueCount = filteredItems.length;

  const selesaiCount = useMemo(() => {
    return filteredItems.filter((i) => i.status === 'Selesai').length;
  }, [filteredItems]);

  const prosesCount = useMemo(() => {
    return filteredItems.filter((i) => i.status === 'Proses').length;
  }, [filteredItems]);

  const rataRataProgres = useMemo(() => {
    if (totalIssueCount === 0) return '0%';
    const pct = (selesaiCount / totalIssueCount) * 100;
    return `${pct.toFixed(2).replace('.', ',')}%`;
  }, [selesaiCount, totalIssueCount]);

  const penyelesaian2026 = useMemo(() => {
    const smt1 = filteredItems.filter((i) => i.periode === 'SMT I').length;
    const smt2 = filteredItems.filter((i) => i.periode === 'SMT II').length;
    return {
      total: smt1 + smt2,
      smt1,
      smt2,
    };
  }, [filteredItems]);

  // 2. Kategori Kasus Data (Kolom Kiri Atas)
  const kategoriKasusData = useMemo(() => {
    const colors: Record<IssueCategoryType, string> = {
      Administrasi: '#84cc16',
      'Perkara Hukum': '#ec4899',
      Sengketa: '#06b6d4',
    };
    return (['Administrasi', 'Perkara Hukum', 'Sengketa'] as IssueCategoryType[]).map((cat) => ({
      name: cat,
      count: filteredItems.filter((i) => i.category === cat).length,
      color: colors[cat],
    }));
  }, [filteredItems]);

  // 3. Status per Kategori Data (Kolom Kiri Bawah: Stacked Bar)
  const statusPerKategoriData = useMemo(() => {
    const cats: IssueCategoryType[] = ['Sengketa', 'Perkara Hukum', 'Administrasi'];
    return cats.map((cat) => {
      const catItems = filteredItems.filter((i) => i.category === cat);
      const total = catItems.length;
      const selesai = catItems.filter((i) => i.status === 'Selesai').length;
      const proses = catItems.filter((i) => i.status === 'Proses').length;
      const selesaiPct = total > 0 ? Math.round((selesai / total) * 100) : 0;
      const prosesPct = total > 0 ? Math.round((proses / total) * 100) : 0;
      return {
        category: cat,
        total,
        selesai,
        proses,
        selesaiPct,
        prosesPct,
      };
    });
  }, [filteredItems]);

  // 4. Jenis Satker Data (Kolom Tengah Atas: Treemap View)
  const jenisSatkerData = useMemo(() => {
    const counts: Record<SatkerType, number> = {
      BLU: 0,
      PNBP: 0,
      PTNBH: 0,
      LLDIKTI: 0,
      'SATKER PUSAT': 0,
    };
    filteredItems.forEach((item) => {
      counts[item.satkerType] = (counts[item.satkerType] || 0) + 1;
    });

    const total = filteredItems.length;
    const colors: Record<SatkerType, string> = {
      BLU: '#2563eb',
      PNBP: '#64748b',
      PTNBH: '#eab308',
      LLDIKTI: '#ea580c',
      'SATKER PUSAT': '#0284c7',
    };
    return (['BLU', 'PNBP', 'PTNBH', 'LLDIKTI', 'SATKER PUSAT'] as SatkerType[]).map((type) => ({
      type,
      count: counts[type],
      percentage: total > 0 ? Math.round((counts[type] / total) * 100) : 0,
      color: colors[type],
    }));
  }, [filteredItems]);

  // 5. Periode Penyelesaian Data (Kolom Tengah Bawah: Horizontal Bar)
  const periodePenyelesaianData = useMemo(() => {
    const total = filteredItems.length;
    const order: PeriodeType[] = ['SMT II', 'SMT I', '2025', 'Proses'];
    const colors: Record<PeriodeType, string> = {
      'SMT II': '#0284c7',
      'SMT I': '#0369a1',
      '2025': '#1d4ed8',
      Proses: '#eab308',
    };
    return order.map((p) => {
      const count = filteredItems.filter((i) => i.periode === p).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        name: p,
        count,
        percentage: pct,
        color: colors[p],
      };
    });
  }, [filteredItems]);

  // 6. Status Permasalahan Donut Data (Kolom Kanan Atas)
  const statusDonutData = useMemo(() => {
    const total = filteredItems.length;
    const selesai = filteredItems.filter((i) => i.status === 'Selesai').length;
    const proses = filteredItems.filter((i) => i.status === 'Proses').length;
    const selesaiPct = total > 0 ? Math.round((selesai / total) * 100) : 0;
    const prosesPct = total > 0 ? Math.round((proses / total) * 100) : 0;
    return [
      { name: 'Proses', value: proses, percentage: prosesPct, color: '#eab308' },
      { name: 'Selesai', value: selesai, percentage: selesaiPct, color: '#ea580c' },
    ];
  }, [filteredItems]);

  // Counts untuk Slicer Kategori & Satker
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Administrasi: 0,
      'Perkara Hukum': 0,
      Sengketa: 0,
    };
    rawItems.forEach((i) => {
      counts[i.category] = (counts[i.category] || 0) + 1;
    });
    return counts;
  }, [rawItems]);

  const satkerCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    rawItems.forEach((i) => {
      counts[i.satker] = (counts[i.satker] || 0) + 1;
    });
    return counts;
  }, [rawItems]);

  const satkerList = useMemo(() => {
    const set = new Set<string>();
    rawItems.forEach((i) => set.add(i.satker));
    return Array.from(set).sort();
  }, [rawItems]);

  return (
    <section className="space-y-6 pt-8 border-t border-slate-200/80" id="bmn-inventory-dashboard">
      {/* Sub-Header Permasalahan BMN */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 shadow-xs">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">
              Permasalahan BMN
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Inventarisasi komprehensif permasalahan BMN, status penyelesaian perkara hukum, dan progres tahapan warkah seluruh Satker.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700 shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
            {rawItems.length} Kasus Terdata
          </span>
        </div>
      </div>

      {/* 1. Scorecard KPI Row (6 Cards - Identik Referensi) */}
      <BmnInventoryStats
        totalSatkerCount={totalSatkerCount}
        totalIssueCount={totalIssueCount}
        selesaiCount={selesaiCount}
        prosesCount={prosesCount}
        rataRataProgres={rataRataProgres}
        penyelesaian2026={penyelesaian2026}
      />

      {/* 2. Middle Section: 3-Column Responsive Grid (100% Identik dengan Referensi PowerBI) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Kolom 1 (Kiri - 4 cols): Kategori Kasus & Status per Kategori */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <KategoriKasusChart
            data={kategoriKasusData}
            onCategoryClick={(cat) => {
              setJenisPengelolaanInitialCategory(cat || 'all');
              setIsJenisPengelolaanModalOpen(true);
            }}
          />
          <StatusPerKategoriChart data={statusPerKategoriData} />
        </div>

        {/* Kolom 2 (Tengah - 5 cols): Jenis Satker & Periode Penyelesaian */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <JenisSatkerTreemap data={jenisSatkerData} />
          <PeriodePenyelesaianChart data={periodePenyelesaianData} />
        </div>

        {/* Kolom 3 (Kanan - 3 cols): Status Permasalahan Donut + Slicers */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <StatusPermasalahanDonut data={statusDonutData} />
          <BmnInventoryFilter
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            selectedSatker={selectedSatker}
            onSelectSatker={setSelectedSatker}
            satkerSearch={satkerSearch}
            onSatkerSearchChange={setSatkerSearch}
            satkerList={satkerList}
            categoryCounts={categoryCounts}
            satkerCounts={satkerCounts}
            totalRawItems={rawItems.length}
          />
        </div>
      </div>

      {/* 3. Data Table Section (Tabel Detail Kasus & Tahapan Warkah) */}
      <BmnInventoryTable
        items={filteredItems}
        tableSearch={tableSearch}
        onTableSearchChange={setTableSearch}
        tablePage={tablePage}
        tablePageSize={tablePageSize}
        onTablePageChange={setTablePage}
        onTablePageSizeChange={setTablePageSize}
        expandedRowId={expandedRowId}
        onToggleExpandRow={(id) =>
          setExpandedRowId((curr) => (curr === id ? null : id))
        }
      />

      {/* 4. Modal Pop-up 15 Jenis Pengelolaan BMN */}
      <JenisPengelolaanModal
        isOpen={isJenisPengelolaanModalOpen}
        onClose={() => setIsJenisPengelolaanModalOpen(false)}
        items={filteredItems}
        initialCategory={jenisPengelolaanInitialCategory}
        activeSatkerFilter={selectedSatker !== 'all' ? selectedSatker : undefined}
      />
    </section>
  );
}
