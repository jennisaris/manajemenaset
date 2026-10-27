import type { AssetIssue } from '@/lib/types';

export type IssueCategory = 'perkara_hukum' | 'sengketa' | 'administrasi';

export const issueCategoryLabels: Record<IssueCategory, string> = {
  perkara_hukum: 'Perkara Hukum',
  sengketa: 'Sengketa',
  administrasi: 'Administrasi',
};

export const issueCategoryColors: Record<IssueCategory, string> = {
  perkara_hukum: '#dc2626',
  sengketa: '#eab308',
  administrasi: '#16a34a',
};

export function getIssueCategory(issue: Pick<AssetIssue, 'issue_type' | 'issue_title'>): IssueCategory {
  const value = `${issue.issue_type} ${issue.issue_title}`.toLowerCase().replaceAll('_', ' ');

  if (/(perkara|hukum|klaim pihak ketiga|aset dikuasai pihak lain|konflik kontrak)/i.test(value)) {
    return 'perkara_hukum';
  }
  if (/(sengketa|batas lahan|konflik)/i.test(value)) {
    return 'sengketa';
  }
  return 'administrasi';
}
