import { NextResponse } from 'next/server';
import { deleteUtilizationFromDb, upsertUtilizationToDb, invalidateMvpCache } from '@/lib/server/local-repository';
import { query } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { canManageAssets } from '@/lib/auth';
import { requireCsrf } from '@/lib/server/csrf-guard';
import type { Utilization } from '@/lib/types';

async function requireManager() {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!canManageAssets(user.role)) return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  return { user };
}

export async function POST(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireManager();
  if (auth.error) return auth.error;
  const { utilization, isNew } = await request.json() as { utilization: Utilization; isNew?: boolean };

  if (auth.user.role === 'Operator Kampus') {
    if (!auth.user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }
    const assetCheck = await query<{ kode_satker: string }>(
      'select kode_satker from assets where id = $1 and coalesce(is_deleted, 0) = 0',
      [utilization.asset_id]
    );
    if (!assetCheck.rows.length || assetCheck.rows[0].kode_satker !== auth.user.kode_satker) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki hak akses untuk mencatat atau mengubah pemanfaatan pada aset kampus lain.' },
        { status: 403 }
      );
    }
  }

  const result = await upsertUtilizationToDb(utilization, isNew);
  invalidateMvpCache();
  return NextResponse.json({ utilization: result, mode: 'postgres' });
}

export async function DELETE(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireManager();
  if (auth.error) return auth.error;
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Utilization id wajib diisi.' }, { status: 400 });

  if (auth.user.role === 'Operator Kampus') {
    if (!auth.user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }
    const utilCheck = await query<{ kode_satker: string }>(
      `select a.kode_satker from asset_utilizations au
       join assets a on au.asset_id = a.id
       where au.id = $1 and coalesce(a.is_deleted, 0) = 0`,
      [id]
    );
    if (!utilCheck.rows.length || utilCheck.rows[0].kode_satker !== auth.user.kode_satker) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki hak akses untuk menghapus pemanfaatan pada aset ini.' },
        { status: 403 }
      );
    }
  }

  await deleteUtilizationFromDb(id);
  invalidateMvpCache();
  return NextResponse.json({ mode: 'postgres' });
}
