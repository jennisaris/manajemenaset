'use client';

import { useMemo, useState } from 'react';
import type { Asset, AssetIssue, Utilization } from '@/lib/types';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import { getOfficialSatker } from '@/lib/satker-data';
import { getIssueStageInfo } from '@/lib/issue-stages';

import {
  UniversityUtilizationSection,
  type UniversityUtilizationData,
} from '@/components/charts/university-utilization-section';
import {
  UniversityIssueHealthSection,
  type UniversityIssueData,
} from '@/components/charts/university-issue-health-section';
import {
  UniversityIssueTable,
  type UniversityIssueItem,
} from '@/components/charts/university-issue-table';

function getNormalizedUniversityKey(asset: {
  campus_name?: string | null;
  nama_satker?: string | null;
  kode_satker?: string | null;
}): string {
  const code6 = extract6DigitKodeSatker(asset.kode_satker);
  const official =
    getOfficialSatker(code6) ||
    getOfficialSatker(asset.nama_satker) ||
    getOfficialSatker(asset.campus_name);
  if (official) {
    return `[${official.kode_satker}] ${official.nama_satker}`;
  }
  let rawName = (asset.nama_satker || asset.campus_name || 'Kampus Utama').trim();
  rawName = rawName.replace(/^\[\d{6}\]\s*/, '').replace(/^\d{6}\s*-\s*/, '').trim();
  if (code6 && rawName) {
    return `[${code6}] ${rawName}`;
  }
  if (code6) return `[${code6}]`;
  return rawName || 'Kampus Utama';
}

const colors = {
  emerald: '#10b981',
  emeraldDark: '#047857',
  sky: '#0284c7',
  rose: '#e11d48',
  amber: '#f59e0b',
  slate: '#64748b',
};

function getIssueStageProgress(status: string): { percentage: number; label: string } {
  const stage = getIssueStageInfo(status);
  return { percentage: stage.cumulativePct, label: stage.displayLabel };
}

export function AdminUniversityCharts({
  assets,
  utilizations,
  issues,
}: {
  assets: Asset[];
  utilizations: Utilization[];
  issues: AssetIssue[];
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [displayLimit, setDisplayLimit] = useState<number>(5);
  const [issuePage, setIssuePage] = useState(1);
  const [expandedUniversity, setExpandedUniversity] = useState<string | null>(null);
  const [issueStatusFilter, setIssueStatusFilter] = useState<'all' | 'issues_only' | 'clean_only'>(
    'all'
  );
  const [issueSortBy, setIssueSortBy] = useState<
    'most_issues' | 'highest_health' | 'total_assets' | 'alphabetical'
  >('most_issues');
  const [detailFilter, setDetailFilter] = useState<'all' | 'unresolved' | 'resolved'>('all');

  // 1. Data Utilisasi Lahan per Universitas / LLDIKTI
  const allUtilizationData = useMemo<UniversityUtilizationData[]>(() => {
    const assetById = new Map(assets.map((a) => [a.id, a]));
    const activeUtilizations = utilizations.filter((u) =>
      ['aktif', 'akan_berakhir'].includes(u.status)
    );

    const uniMap = new Map<
      string,
      { count: number; area: number; totalAssets: number; kodeSatkers: Set<string> }
    >();

    for (const asset of assets) {
      const uni = getNormalizedUniversityKey(asset);
      if (!uniMap.has(uni)) {
        uniMap.set(uni, { count: 0, area: 0, totalAssets: 0, kodeSatkers: new Set() });
      }
      uniMap.get(uni)!.totalAssets += 1;
      if (asset.kode_satker) {
        uniMap.get(uni)!.kodeSatkers.add(asset.kode_satker);
      }
    }

    for (const util of activeUtilizations) {
      const asset = assetById.get(util.asset_id);
      if (!asset) continue;
      const uni = getNormalizedUniversityKey(asset);
      const record = uniMap.get(uni);
      if (record) {
        record.count += 1;
        record.area += Number(util.utilized_area_m2 || 0);
      }
    }

    return Array.from(uniMap.entries())
      .map(([university, data]) => ({
        university,
        kodeSatkers: Array.from(data.kodeSatkers),
        utilizedLandCount: data.count,
        utilizedAreaM2: data.area,
        totalAssets: data.totalAssets,
      }))
      .sort((a, b) => b.utilizedLandCount - a.utilizedLandCount || b.utilizedAreaM2 - a.utilizedAreaM2)
      .map((item, index) => ({
        ...item,
        rank: index + 1,
        rankLabel: `#${index + 1}`,
      }));
  }, [assets, utilizations]);

  // Filtered & Sliced Utilization Data
  const filteredUtilizationData = useMemo(() => {
    let result = allUtilizationData;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.university.toLowerCase().includes(query) ||
          item.kodeSatkers?.some(
            (k: string) =>
              k.toLowerCase().includes(query) ||
              Boolean(extract6DigitKodeSatker(k)?.includes(query))
          )
      );
    }
    result = result.slice(0, displayLimit);
    return result;
  }, [allUtilizationData, searchQuery, displayLimit]);

  // 2. Data Aset Bermasalah vs Normal per Universitas / LLDIKTI
  const allIssueData = useMemo<UniversityIssueData[]>(() => {
    const assetPortfolio = assets.filter(
      (asset) => asset.asset_type === 'land' || asset.asset_type === 'building'
    );
    const unresolvedIssues = issues.filter((i) => i.status !== 'selesai');
    const problematicAssetIds = new Set(unresolvedIssues.map((i) => i.asset_id));
    const assetById = new Map(assetPortfolio.map((a) => [a.id, a]));

    const uniMap = new Map<
      string,
      {
        land: number;
        building: number;
        normal: number;
        problematic: number;
        totalIssues: number;
        resolvedIssues: number;
        totalStagePoints: number;
        issueCounts: Map<string, { count: number; totalStagePoints: number }>;
        issueList: UniversityIssueItem[];
        kodeSatkers: Set<string>;
      }
    >();

    for (const asset of assetPortfolio) {
      const uni = getNormalizedUniversityKey(asset);
      if (!uniMap.has(uni)) {
        uniMap.set(uni, {
          land: 0,
          building: 0,
          normal: 0,
          problematic: 0,
          totalIssues: 0,
          resolvedIssues: 0,
          totalStagePoints: 0,
          issueCounts: new Map(),
          issueList: [],
          kodeSatkers: new Set(),
        });
      }
      const record = uniMap.get(uni)!;
      if (asset.kode_satker) {
        record.kodeSatkers.add(asset.kode_satker);
      }
      if (asset.asset_type === 'land') record.land += 1;
      if (asset.asset_type === 'building') record.building += 1;

      if (problematicAssetIds.has(asset.id)) {
        record.problematic += 1;
      } else {
        record.normal += 1;
      }
    }

    // Process Issues
    for (const issue of issues) {
      const asset = issue.asset_id != null ? assetById.get(issue.asset_id) : undefined;
      if (!asset) continue;
      const uni = getNormalizedUniversityKey(asset);
      const record = uniMap.get(uni);
      if (!record) continue;

      const isResolved = issue.status === 'selesai';
      const progressInfo = getIssueStageProgress(issue.status);

      record.totalIssues += 1;
      if (isResolved) record.resolvedIssues += 1;
      record.totalStagePoints += progressInfo.percentage;

      const issueLabel = issue.issue_type.replaceAll('_', ' ');
      if (!record.issueCounts.has(issueLabel)) {
        record.issueCounts.set(issueLabel, { count: 0, totalStagePoints: 0 });
      }
      const cat = record.issueCounts.get(issueLabel)!;
      cat.count += 1;
      cat.totalStagePoints += progressInfo.percentage;

      record.issueList.push({
        id: issue.id,
        title: issue.issue_title,
        issueType: issue.issue_type,
        category: issue.kategori_kasus || 'Umum',
        namaBarang: issue.nama_barang || null,
        nup: issue.nup || null,
        description: issue.description || issue.uraian_kasus || null,
        status: issue.status,
        isResolved,
        progress: progressInfo.percentage,
        stageLabel: progressInfo.label,
      });
    }

    return Array.from(uniMap.entries()).map(([university, data], index) => {
      const totalAssets = data.land + data.building;
      const problemPercentage =
        totalAssets > 0 ? Math.round((data.problematic / totalAssets) * 100) : 0;
      const healthPercentage = 100 - problemPercentage;

      const issueBreakdown = Array.from(data.issueCounts.entries())
        .map(([label, c]) => ({
          label,
          count: c.count,
          progress: c.count > 0 ? Math.round(c.totalStagePoints / c.count) : 0,
          progressLabel: `${c.count > 0 ? Math.round(c.totalStagePoints / c.count) : 0}%`,
        }))
        .sort((a, b) => b.count - a.count);

      return {
        rank: index + 1,
        rankLabel: `#${index + 1}`,
        university,
        kodeSatkers: Array.from(data.kodeSatkers),
        landAssets: data.land,
        buildingAssets: data.building,
        normalAssets: data.normal,
        problematicAssets: data.problematic,
        totalAssets,
        problemPercentage,
        healthPercentage,
        totalIssues: data.totalIssues,
        resolvedIssues: data.resolvedIssues,
        issueBreakdown,
        issueList: data.issueList,
      };
    });
  }, [assets, issues]);

  // Filtering & Sorting of Universities Table
  const filteredAndSortedIssueData = useMemo(() => {
    let list = [...allIssueData];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.university.toLowerCase().includes(q) ||
          item.kodeSatkers?.some(
            (k) => k.toLowerCase().includes(q) || Boolean(extract6DigitKodeSatker(k)?.includes(q))
          )
      );
    }

    if (issueStatusFilter === 'issues_only') {
      list = list.filter((item) => item.problematicAssets > 0 || item.totalIssues > 0);
    } else if (issueStatusFilter === 'clean_only') {
      list = list.filter((item) => item.problematicAssets === 0 && item.totalIssues === 0);
    }

    if (issueSortBy === 'most_issues') {
      list.sort((a, b) => b.problematicAssets - a.problematicAssets || b.totalIssues - a.totalIssues);
    } else if (issueSortBy === 'highest_health') {
      list.sort((a, b) => b.healthPercentage - a.healthPercentage || b.totalAssets - a.totalAssets);
    } else if (issueSortBy === 'total_assets') {
      list.sort((a, b) => b.totalAssets - a.totalAssets);
    } else if (issueSortBy === 'alphabetical') {
      list.sort((a, b) => a.university.localeCompare(b.university));
    }

    return list.map((item, idx) => ({
      ...item,
      rank: idx + 1,
      rankLabel: `#${idx + 1}`,
    }));
  }, [allIssueData, searchQuery, issueStatusFilter, issueSortBy]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredAndSortedIssueData.length / pageSize));
  const pagedIssueData = useMemo(() => {
    const start = (issuePage - 1) * pageSize;
    return filteredAndSortedIssueData.slice(start, start + pageSize);
  }, [filteredAndSortedIssueData, issuePage, pageSize]);

  // Total Portfolio KPI counters
  const totalAssetsCount = assets.filter(
    (a) => a.asset_type === 'land' || a.asset_type === 'building'
  ).length;
  const unresolvedIssuesSet = new Set(
    issues.filter((i) => i.status !== 'selesai').map((i) => i.asset_id)
  );
  const totalProblematicCount = assets.filter(
    (a) =>
      (a.asset_type === 'land' || a.asset_type === 'building') &&
      unresolvedIssuesSet.has(a.id)
  ).length;
  const totalNormalCount = totalAssetsCount - totalProblematicCount;
  const totalIssuesCount = issues.length;

  return (
    <div className="space-y-8" id="university-charts">
      {/* 1. Utilisasi Aset Section */}
      <UniversityUtilizationSection
        data={filteredUtilizationData}
        totalUniversities={allUtilizationData.length}
        displayLimit={displayLimit}
        onDisplayLimitChange={setDisplayLimit}
        colors={colors}
      />

      {/* 2. Portfolio Health Section */}
      <UniversityIssueHealthSection
        data={allIssueData}
        totalAssets={totalAssetsCount}
        totalNormal={totalNormalCount}
        totalProblematic={totalProblematicCount}
        totalIssuesCount={totalIssuesCount}
        colors={colors}
      />

      {/* 3. Detailed University Table Section */}
      <UniversityIssueTable
        data={pagedIssueData}
        expandedUniversity={expandedUniversity}
        onToggleExpand={(uni) =>
          setExpandedUniversity((current) => (current === uni ? null : uni))
        }
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          setIssuePage(1);
        }}
        issueStatusFilter={issueStatusFilter}
        onStatusFilterChange={(f) => {
          setIssueStatusFilter(f);
          setIssuePage(1);
        }}
        issueSortBy={issueSortBy}
        onSortByChange={(s) => {
          setIssueSortBy(s);
          setIssuePage(1);
        }}
        detailFilter={detailFilter}
        onDetailFilterChange={setDetailFilter}
        currentPage={issuePage}
        totalPages={totalPages}
        onPageChange={setIssuePage}
        pageSize={pageSize}
      />
    </div>
  );
}
