import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/session';
import { bulkUpsertAssetsToDb, invalidateMvpCache, recordActivityLog } from '@/lib/server/local-repository';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { logger } from '@/lib/server/logger';
import { query } from '@/lib/server/db';
import type { Asset } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const csrfError = await requireCsrf();
    if (csrfError) return csrfError;

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Tidak terotentikasi' }, { status: 401 });
    }

    const body = await request.json();
    const { items } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Data aset temporary kosong' }, { status: 400 });
    }

    const isOperator = user.role === 'Operator Kampus';
    if (isOperator && !user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker yang valid.' }, { status: 403 });
    }

    if (isOperator) {
      const existingIds = items
        .map((item: Partial<Asset>) => Number(item.id))
        .filter((id: number) => Number.isInteger(id) && id > 0);
      if (existingIds.length > 0) {
        const owned = await query<{ id: number }>(
          'select id from assets where id = any($1::bigint[]) and kode_satker = $2 and coalesce(is_deleted, 0) = 0',
          [existingIds, user.kode_satker]
        );
        if (owned.rows.length !== existingIds.length) {
          return NextResponse.json({ error: 'Bulk upload mengandung aset di luar scope Satker Anda.' }, { status: 403 });
        }
      }
    }

    const preparedAssets: Asset[] = items.map((item: Partial<Asset>) => {
      const numericId = typeof item.id === 'number' && Number.isInteger(item.id) && item.id > 0
        ? item.id
        : (typeof item.id === 'string' && /^\d+$/.test(item.id) ? Number(item.id) : undefined);
      return {
        ...item,
        id: numericId,
        verification_status: isOperator ? 'menunggu_verifikasi' : (item.verification_status || 'terverifikasi'),
        campus_name: item.campus_name || user.university_name || 'Portofolio Kemdiktisaintek',
        kode_satker: isOperator ? user.kode_satker : item.kode_satker,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as Asset;
    });

    const insertedAssets = await bulkUpsertAssetsToDb(preparedAssets);
    invalidateMvpCache();

    await recordActivityLog({
      actor: user,
      action: 'BULK_UPLOAD',
      module: 'DATA_ASET',
      entityId: null,
      description: `Mengunggah massal ${insertedAssets.length} data aset melalui impor Excel`,
      metadata: {
        submitted_count: items.length,
        saved_count: insertedAssets.length,
        kode_satker: isOperator ? user.kode_satker : null,
      },
      request,
    });

    return NextResponse.json({
      success: true,
      count: insertedAssets.length,
      assets: insertedAssets,
    });
  } catch (error: any) {
    logger.error('Bulk Upload Aset error', 'assets', { error: error.message || 'Unknown error' });
    return NextResponse.json({ error: error.message || 'Gagal memproses bulk upload aset' }, { status: 500 });
  }
}
