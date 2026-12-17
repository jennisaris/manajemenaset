import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/session';
import { canManageUsers } from '@/lib/auth';
import { getActivityLogsFromDb } from '@/lib/server/local-repository';
import { logger } from '@/lib/server/logger';

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!canManageUsers(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden. Menu Log Aktivitas hanya dapat diakses oleh Superadmin.' },
        { status: 403 }
      );
    }

    const url = new URL(request.url);
    const search = url.searchParams.get('search') ?? undefined;
    const moduleFilter = url.searchParams.get('module') ?? undefined;
    const actionFilter = url.searchParams.get('action') ?? undefined;
    const userEmail = url.searchParams.get('userEmail') ?? undefined;
    const dateFrom = url.searchParams.get('dateFrom') ?? undefined;
    const dateTo = url.searchParams.get('dateTo') ?? undefined;
    const rawLimit = Number(url.searchParams.get('limit') ?? 25);
    const rawOffset = Number(url.searchParams.get('offset') ?? 0);

    const limit = Math.max(1, Math.min(Number.isFinite(rawLimit) ? rawLimit : 25, 200));
    const offset = Math.max(0, Number.isFinite(rawOffset) ? rawOffset : 0);

    const data = await getActivityLogsFromDb({
      search,
      module: moduleFilter,
      action: actionFilter,
      userEmail,
      dateFrom,
      dateTo,
      limit,
      offset,
    });

    return NextResponse.json({
      ...data,
      meta: {
        limit,
        offset,
        total: data.total,
      },
    });
  } catch (error) {
    logger.error('Failed to fetch activity logs', 'activity-log', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal mengambil data log aktivitas.' },
      { status: 500 }
    );
  }
}
