export const ISSUE_TYPE_OPTIONS = [
  'Administrasi',
  'Sengketa Tanah',
  'Perkara Hukum',
  'Klaim Pihak Ketiga',
  'Dokumen Bermasalah',
  'Batas Lahan Tidak Jelas',
  'Utilisasi Tidak Sesuai',
  'Bangunan Rusak',
  'Aset Dikuasai Pihak Lain',
  'Konflik Kontrak',
  'Lainnya',
] as const;

export const ISSUE_PRIORITY_OPTIONS = [
  'Rendah',
  'Sedang',
  'Tinggi',
  'Mendesak',
] as const;

export function toTitleCaseLabel(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .replaceAll('_', ' ')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : ''))
    .join(' ');
}

export function normalizeIssueTypeLabel(raw: string | null | undefined): string {
  const formatted = toTitleCaseLabel(raw);
  return formatted || 'Lainnya';
}

export function normalizePriorityLabel(raw: string | null | undefined): string {
  const formatted = toTitleCaseLabel(raw);
  return formatted || 'Sedang';
}
