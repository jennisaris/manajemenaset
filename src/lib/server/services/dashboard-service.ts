import 'server-only';
import { logger } from '@/lib/server/logger';
import { query } from '@/lib/server/db';
import { getAssetCountFromDb, getAssetsFromDb } from '@/lib/server/repositories/asset-repository';
import { getUtilizationsFromDb } from '@/lib/server/repositories/utilization-repository';
import { getIssuesFromDb } from '@/lib/server/repositories/issue-repository';
import { createTtlCache } from '@/lib/server/cache';
import { mockSummary } from '@/lib/mock-data';
import type { DashboardSummary } from '@/lib/types';

export type MvpDataOptions = {
  assetLimit?: number;
  assetOffset?: number;
  kodeSatker?: string | null;
  role?: string;
};

const summaryCache = createTtlCache<string, DashboardSummary>(60_000); // 60s TTL
const mvpCache = createTtlCache<string, any>(60_000); // 60s TTL

export function invalidateMvpCache(): void {
  summaryCache.invalidateAll();
  mvpCache.invalidateAll();
}

export function getDashboardSummaryQuery(kodeSatker?: string | null): string {
  if (kodeSatker && kodeSatker.trim()) {
    const escaped = kodeSatker.trim().replace(/'/g, "''");
    return `
    select
      count(*) filter (where asset_type = 'land')::bigint as total_land,
      count(*) filter (where asset_type = 'building')::bigint as total_building,
      count(*) filter (where verification_status = 'terverifikasi')::bigint as verified_assets,
      count(*) filter (where verification_status = 'menunggu_verifikasi')::bigint as pending_verification,
      (select count(*) filter (where status in ('aktif','akan_berakhir')) from asset_utilizations au join assets a2 on au.asset_id = a2.id where (a2.kode_satker = '${escaped}' or a2.kode_satker ilike '%${escaped}%') and coalesce(a2.is_deleted, 0) = 0)::bigint as active_utilizations,
      (select count(*) filter (where status <> 'selesai') from asset_issues ai join assets a3 on ai.asset_id = a3.id where (a3.kode_satker = '${escaped}' or a3.kode_satker ilike '%${escaped}%') and coalesce(a3.is_deleted, 0) = 0)::bigint as active_issues
    from assets
    where coalesce(is_deleted, 0) = 0 and (kode_satker = '${escaped}' or kode_satker ilike '%${escaped}%')
  `.trim();
  }
  return `
    select
      count(*) filter (where asset_type = 'land')::bigint as total_land,
      count(*) filter (where asset_type = 'building')::bigint as total_building,
      count(*) filter (where verification_status = 'terverifikasi')::bigint as verified_assets,
      count(*) filter (where verification_status = 'menunggu_verifikasi')::bigint as pending_verification,
      (select count(*) filter (where status in ('aktif','akan_berakhir')) from asset_utilizations)::bigint as active_utilizations,
      (select count(*) filter (where status <> 'selesai') from asset_issues)::bigint as active_issues
    from assets
    where coalesce(is_deleted, 0) = 0
  `.trim();
}

export function getDashboardSummaryParameterized(kodeSatker?: string | null): { text: string; params: unknown[] } {
  if (kodeSatker && kodeSatker.trim()) {
    const trimmed = kodeSatker.trim();
    const text = `
    select
      count(*) filter (where asset_type = 'land')::bigint as total_land,
      count(*) filter (where asset_type = 'building')::bigint as total_building,
      count(*) filter (where verification_status = 'terverifikasi')::bigint as verified_assets,
      count(*) filter (where verification_status = 'menunggu_verifikasi')::bigint as pending_verification,
      (select count(*) filter (where status in ('aktif','akan_berakhir')) from asset_utilizations au join assets a2 on au.asset_id = a2.id where (a2.kode_satker = $1 or a2.kode_satker ilike $2) and coalesce(a2.is_deleted, 0) = 0)::bigint as active_utilizations,
      (select count(*) filter (where status <> 'selesai') from asset_issues ai join assets a3 on ai.asset_id = a3.id where (a3.kode_satker = $1 or a3.kode_satker ilike $2) and coalesce(a3.is_deleted, 0) = 0)::bigint as active_issues
    from assets
    where coalesce(is_deleted, 0) = 0 and (kode_satker = $1 or kode_satker ilike $2)
  `.trim();
    return { text, params: [trimmed, `%${trimmed}%`] };
  }
  return {
    text: getDashboardSummaryQuery(),
    params: [],
  };
}

export async function getDashboardSummary(kodeSatker?: string | null): Promise<DashboardSummary> {
  const cacheKey = `summary:${kodeSatker || 'all'}`;
  const cached = summaryCache.get(cacheKey);
  if (cached) return cached;

  try {
    const { text, params } = getDashboardSummaryParameterized(kodeSatker);
    const { rows } = await query(text, params);
    const row = rows[0] ?? {};
    const result: DashboardSummary = {
      total_land: Number(row.total_land ?? 0),
      total_building: Number(row.total_building ?? 0),
      total_land_area_m2: 0,
      total_building_area_m2: 0,
      verified_assets: Number(row.verified_assets ?? 0),
      pending_verification: Number(row.pending_verification ?? 0),
      active_utilizations: Number(row.active_utilizations ?? 0),
      active_issues: Number(row.active_issues ?? 0),
    };
    summaryCache.set(cacheKey, result);
    return result;
  } catch (err) {
    logger.error('Gagal mengambil ringkasan dashboard', 'dashboard-service', { error: err instanceof Error ? err.message : String(err), kodeSatker });
    return mockSummary;
  }
}

export async function getMvpData(options: MvpDataOptions = {}) {
  const assetLimit = options.assetLimit && options.assetLimit > 0 ? options.assetLimit : 100000;
  const assetOffset = Math.max(0, options.assetOffset ?? 0);
  const kodeSatker = options.kodeSatker?.trim() || null;
  const role = options.role || 'all';
  const cacheKey = `mvp:${role}:${kodeSatker || 'all'}:${assetLimit}:${assetOffset}`;

  const cached = mvpCache.get(cacheKey);
  if (cached) return cached;

  try {
    const [assets, totalAssets, utilizations, issues, summary] = await Promise.all([
      getAssetsFromDb({
        limit: assetLimit,
        offset: assetOffset,
        kode_satker: kodeSatker || undefined,
      }).catch((err) => {
        logger.error('Gagal mengambil daftar aset', 'dashboard-service', { error: err instanceof Error ? err.message : String(err) });
        return [];
      }),
      getAssetCountFromDb({
        kode_satker: kodeSatker || undefined,
      }).catch((err) => {
        logger.error('Gagal menghitung total aset', 'dashboard-service', { error: err instanceof Error ? err.message : String(err) });
        return 0;
      }),
      getUtilizationsFromDb().catch((err) => {
        logger.error('Gagal mengambil data utilisasi aset', 'dashboard-service', { error: err instanceof Error ? err.message : String(err) });
        return [];
      }),
      getIssuesFromDb().catch((err) => {
        logger.error('Gagal mengambil data permasalahan aset', 'dashboard-service', { error: err instanceof Error ? err.message : String(err) });
        return [];
      }),
      getDashboardSummary(kodeSatker),
    ]);

    const result = {
      assets,
      summary: summary || mockSummary,
      utilizations,
      issues,
      pagination: {
        assets: {
          limit: assetLimit,
          offset: assetOffset,
          total: totalAssets,
          returned: assets.length,
          hasMore: assetOffset + assets.length < totalAssets,
        },
      },
    };

    mvpCache.set(cacheKey, result);
    return result;
  } catch {
    return {
      assets: [],
      summary: mockSummary,
      utilizations: [],
      issues: [],
      pagination: { assets: { limit: assetLimit, offset: assetOffset, total: 0, returned: 0, hasMore: false } },
    };
  }
}
