/**
 * Modul Standar Tahapan & Pembobotan Penyelesaian Permasalahan BMN
 * Sesuai Standar Kemdiktisaintek:
 * 1. Pengumpulan Dokumen Pencatatan BMN Dari Aplikasi SIMAN - Bobot 5% (Akumulatif: 5%)
 * 2. Pengumpulan Informasi/Dokumen Kronologi/Peralatan/Pengolahan - Bobot 10% (Akumulatif: 15%)
 * 3. Penyelesaian Tahap 1 Dan Tindak Lanjut (Lingkup KPB Dan Biro Keuangan) - Bobot 20% (Akumulatif: 35%)
 * 4. Penyelesaian Tahap 2 Dan Tindak Lanjut (Lingkup Internal Pengguna Barang, Instansi Lainnya) - Bobot 25% (Akumulatif: 60%)
 * 5. Penyelesaian Tahap 3 dan Tindak Lanjut (Lingkup Pengguna Barang dan Pengelola Barang) - Bobot 35% (Akumulatif: 95%)
 * 6. Selesai - Bobot 5% (Akumulatif: 100%)
 */

export interface IssueStageConfig {
  key: string;
  stageNumber: number;
  weight: number;
  cumulativePct: number;
  fullTitle: string;
  shortLabel: string;
  displayLabel: string;
  barColor: string;
  badgeTone: string;
}

export const ISSUE_STAGES: Record<string, IssueStageConfig> = {
  tahap_siman: {
    key: 'tahap_siman',
    stageNumber: 1,
    weight: 5,
    cumulativePct: 5,
    fullTitle: 'Pengumpulan Dokumen Pencatatan BMN Dari Aplikasi SIMAN',
    shortLabel: 'Tahap 1',
    displayLabel: 'Tahap 1: Pengumpulan Dokumen Pencatatan BMN Dari Aplikasi SIMAN (5%)',
    barColor: 'bg-sky-400',
    badgeTone: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  tahap_kronologi: {
    key: 'tahap_kronologi',
    stageNumber: 2,
    weight: 10,
    cumulativePct: 15,
    fullTitle: 'Pengumpulan Informasi/Dokumen Kronologi/Peralatan/Pengolahan',
    shortLabel: 'Tahap 2',
    displayLabel: 'Tahap 2: Pengumpulan Informasi/Dokumen Kronologi/Peralatan/Pengolahan (15%)',
    barColor: 'bg-indigo-500',
    badgeTone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  tahap_1_kpb_biro: {
    key: 'tahap_1_kpb_biro',
    stageNumber: 3,
    weight: 20,
    cumulativePct: 35,
    fullTitle: 'Penyelesaian Tahap 1 Dan Tindak Lanjut (Lingkup KPB Dan Biro Keuangan)',
    shortLabel: 'Tahap 3',
    displayLabel: 'Tahap 3: Penyelesaian Tahap 1 Dan Tindak Lanjut (Lingkup KPB Dan Biro Keuangan) (35%)',
    barColor: 'bg-amber-500',
    badgeTone: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  tahap_2_internal: {
    key: 'tahap_2_internal',
    stageNumber: 4,
    weight: 25,
    cumulativePct: 60,
    fullTitle: 'Penyelesaian Tahap 2 Dan Tindak Lanjut (Lingkup Internal Pengguna Barang, Instansi Lainnya)',
    shortLabel: 'Tahap 4',
    displayLabel: 'Tahap 4: Penyelesaian Tahap 2 Dan Tindak Lanjut (Lingkup Internal Pengguna Barang, Instansi Lainnya) (60%)',
    barColor: 'bg-[#165DFF]',
    badgeTone: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  tahap_3_pengelola: {
    key: 'tahap_3_pengelola',
    stageNumber: 5,
    weight: 35,
    cumulativePct: 95,
    fullTitle: 'Penyelesaian Tahap 3 dan Tindak Lanjut (Lingkup Pengguna Barang dan Pengelola Barang)',
    shortLabel: 'Tahap 5',
    displayLabel: 'Tahap 5: Penyelesaian Tahap 3 dan Tindak Lanjut (Lingkup Pengguna Barang dan Pengelola Barang) (95%)',
    barColor: 'bg-violet-600',
    badgeTone: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  selesai: {
    key: 'selesai',
    stageNumber: 6,
    weight: 5,
    cumulativePct: 100,
    fullTitle: 'Selesai',
    shortLabel: 'Tahap 6',
    displayLabel: 'Tahap 6: Selesai (100%)',
    barColor: 'bg-emerald-500',
    badgeTone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const ISSUE_STAGE_OPTIONS: IssueStageConfig[] = [
  ISSUE_STAGES.tahap_siman,
  ISSUE_STAGES.tahap_kronologi,
  ISSUE_STAGES.tahap_1_kpb_biro,
  ISSUE_STAGES.tahap_2_internal,
  ISSUE_STAGES.tahap_3_pengelola,
  ISSUE_STAGES.selesai,
];

/**
 * Menentukan konfigurasi tahapan dan pembobotan dari status string apa pun
 * Dilengkapi backward compatibility untuk data historis (permasalahan, sedang_ditindaklanjuti, dll.)
 */
export function getIssueStageInfo(rawStatus: string | null | undefined): IssueStageConfig {
  const norm = (rawStatus || '').toLowerCase().trim();

  if (norm === 'selesai') {
    return ISSUE_STAGES.selesai;
  }
  if (norm === 'tahap_3_pengelola' || norm.includes('tahap 3') || norm.includes('pengelola barang')) {
    return ISSUE_STAGES.tahap_3_pengelola;
  }
  if (
    norm === 'tahap_2_internal' ||
    norm === 'sedang_ditindaklanjuti' ||
    norm === 'tindak_lanjut' ||
    norm.includes('tahap 2') ||
    norm.includes('instansi lainnya')
  ) {
    return ISSUE_STAGES.tahap_2_internal;
  }
  if (
    norm === 'tahap_1_kpb_biro' ||
    norm === 'investigasi' ||
    norm === 'dalam_proses' ||
    norm === 'proses_penanganan' ||
    norm === 'proses' ||
    norm.includes('tahap 1') ||
    norm.includes('biro keuangan')
  ) {
    return ISSUE_STAGES.tahap_1_kpb_biro;
  }
  if (norm === 'tahap_kronologi' || norm.includes('kronologi') || norm.includes('pengolahan')) {
    return ISSUE_STAGES.tahap_kronologi;
  }
  if (
    norm === 'tahap_siman' ||
    norm === 'permasalahan' ||
    norm === 'identifikasi_masalah' ||
    norm === 'dicatat' ||
    norm === 'belum_ditindaklanjuti' ||
    norm.includes('siman')
  ) {
    return ISSUE_STAGES.tahap_siman;
  }

  // Default awal jika tidak ada status yang cocok: Tahap 1
  return ISSUE_STAGES.tahap_siman;
}

/**
 * Mengambil label tahapan berdasarkan rata-rata persentase kumulatif numerik
 */
export function getStageLabelFromPercentage(pct: number): string {
  if (pct >= 100) return ISSUE_STAGES.selesai.displayLabel;
  if (pct >= 90) return ISSUE_STAGES.tahap_3_pengelola.displayLabel;
  if (pct >= 55) return ISSUE_STAGES.tahap_2_internal.displayLabel;
  if (pct >= 30) return ISSUE_STAGES.tahap_1_kpb_biro.displayLabel;
  if (pct >= 12) return ISSUE_STAGES.tahap_kronologi.displayLabel;
  return ISSUE_STAGES.tahap_siman.displayLabel;
}
