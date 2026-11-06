'use client';

import { useEffect, useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import type { Asset, AssetIssue } from '@/lib/types';
import { getIssueStageInfo, type IssueStageConfig } from '@/lib/issue-stages';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import { getOfficialSatker } from '@/lib/satker-data';

import { BmnInventoryStats } from '@/components/inventory/bmn-inventory-stats';
import { BmnInventoryFilter } from '@/components/inventory/bmn-inventory-filter';
import { BmnInventoryCharts } from '@/components/inventory/bmn-inventory-charts';
import { BmnInventoryTable } from '@/components/inventory/bmn-inventory-table';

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
  if (bluKeywords.some((k) => upper.includes(k))) {
    return 'BLU';
  }

  return 'PNBP';
}

// Klasifikasi kategori kasus dari teks
export function classifyIssueCategory(title: string, type?: string): IssueCategoryType {
  const text = `${title} ${type || ''}`.toLowerCase();
  if (
    text.includes('perkara') ||
    text.includes('gugatan') ||
    text.includes('pengadilan') ||
    text.includes('kasasi') ||
    text.includes('hukum')
  ) {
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
      const satkerType = (iss.jenis_satker as SatkerType) || classifySatkerType(satkerName);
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

  // 2. Status per Kategori Data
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

  // 3. Jenis Satker Data
  const jenisSatkerData = useMemo(() => {
    const counts: Record<SatkerType, number> = {
      BLU: 0,
      LLDIKTI: 0,
      PNBP: 0,
      PTNBH: 0,
      'SATKER PUSAT': 0,
    };
    filteredItems.forEach((item) => {
      counts[item.satkerType] = (counts[item.satkerType] || 0) + 1;
    });

    const total = filteredItems.length;
    return (Object.keys(counts) as SatkerType[]).map((type) => ({
      type,
      count: counts[type],
      percentage: total > 0 ? Math.round((counts[type] / total) * 100) : 0,
    }));
  }, [filteredItems]);

  // 4. Kategori Kasus Data
  const kategoriKasusData = useMemo(() => {
    const colors: Record<IssueCategoryType, string> = {
      Sengketa: '#f59e0b',
      'Perkara Hukum': '#e11d48',
      Administrasi: '#0284c7',
    };
    return (['Sengketa', 'Perkara Hukum', 'Administrasi'] as IssueCategoryType[]).map((cat) => ({
      name: cat,
      value: filteredItems.filter((i) => i.category === cat).length,
      color: colors[cat],
    }));
  }, [filteredItems]);

  // Satker dropdown list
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
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-black text-slate-900">
                Permasalahan BMN
              </h3>
              <span className="hidden sm:inline-flex items-center rounded-full bg-rose-50 border border-rose-200 px-3 py-0.5 text-xs font-extrabold text-rose-700">
                Monitoring Sengketa & Legalitas
              </span>
            </div>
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

      {/* 1. KPI Counts */}
      <BmnInventoryStats
        totalSatkerCount={totalSatkerCount}
        totalIssueCount={totalIssueCount}
        selesaiCount={selesaiCount}
        prosesCount={prosesCount}
        rataRataProgres={rataRataProgres}
        penyelesaian2026={penyelesaian2026}
      />

      {/* 2. Filter & Slicers */}
      <BmnInventoryFilter
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedSatker={selectedSatker}
        onSelectSatker={setSelectedSatker}
        satkerSearch={satkerSearch}
        onSatkerSearchChange={setSatkerSearch}
        satkerList={satkerList}
        totalRawItems={rawItems.length}
        filteredCount={filteredItems.length}
      />

      {/* 3. Charts Section */}
      <BmnInventoryCharts
        statusPerKategoriData={statusPerKategoriData}
        jenisSatkerData={jenisSatkerData}
        kategoriKasusData={kategoriKasusData}
      />

      {/* 4. Data Table Section */}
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
    </section>
  );
}
