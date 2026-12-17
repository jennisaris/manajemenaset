import { NextResponse } from 'next/server';
import { deleteIssueProgressFromDb, getIssueProgressFromDb, upsertIssueProgressToDb, invalidateMvpCache, recordActivityLog } from '@/lib/server/local-repository';
import { query } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { canManageAssets } from '@/lib/auth';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import type { IssueProgress } from '@/lib/types';

function sameSatker(left: string | null | undefined, right: string | null | undefined) {
  if (!left || !right) return false;
  return left === right || extract6DigitKodeSatker(left) === extract6DigitKodeSatker(right);
}

async function requireUser() {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  return { user };
}

export async function GET() {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const progress = await getIssueProgressFromDb();
  if (auth.user.role !== 'Operator Kampus') {
    return NextResponse.json({ progress, mode: 'postgres' });
  }
  if (!auth.user.kode_satker) {
    return NextResponse.json({ progress: [], mode: 'postgres' });
  }
  const scoped = await query<{ id: number }>(
    `select ip.id from issue_progress ip
     join asset_issues ai on ip.issue_id = ai.id
     left join assets a on ai.asset_id = a.id and coalesce(a.is_deleted, 0) = 0
     where coalesce(a.kode_satker, ai.source_kode_satker) = $1`,
    [auth.user.kode_satker]
  );
  const allowed = new Set(scoped.rows.map((row) => Number(row.id)));
  return NextResponse.json({ progress: progress.filter((item) => allowed.has(item.id)), mode: 'postgres' });
}

export async function POST(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireUser();
  if (auth.error) return auth.error;
  if (!canManageAssets(auth.user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const progress = await request.json() as IssueProgress;

  if (auth.user.role === 'Operator Kampus') {
    if (!auth.user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }
    const issueCheck = await query<{ kode_satker: string | null }>(
      `select coalesce(a.kode_satker, ai.source_kode_satker) as kode_satker
       from asset_issues ai
       left join assets a on ai.asset_id = a.id and coalesce(a.is_deleted, 0) = 0
       where ai.id = $1`,
      [progress.issue_id]
    );
    if (!issueCheck.rows.length || !sameSatker(issueCheck.rows[0].kode_satker, auth.user.kode_satker)) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki hak akses untuk menambahkan progres pada permasalahan aset ini.' },
        { status: 403 }
      );
    }
  }

  const isUpdate = Boolean(progress.id && Number(progress.id) > 0);
  const result = await upsertIssueProgressToDb(progress);
  invalidateMvpCache();

  await recordActivityLog({
    actor: auth.user,
    action: isUpdate ? 'UPDATE' : 'CREATE',
    module: 'PROGRES_MASALAH',
    entityId: result.id,
    description: `${isUpdate ? 'Memperbarui' : 'Menambahkan'} progres permasalahan #${result.issue_id} (status: ${result.status})`,
    metadata: {
      progress_id: result.id,
      issue_id: result.issue_id,
      progress_date: result.progress_date,
      status: result.status,
      responsible_person: result.responsible_person ?? null,
    },
    request,
  });

  return NextResponse.json({ progress: result, mode: 'postgres' });
}

export async function DELETE(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireUser();
  if (auth.error) return auth.error;
  if (!canManageAssets(auth.user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'ID progress wajib diisi.' }, { status: 400 });

  if (auth.user.role === 'Operator Kampus') {
    if (!auth.user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }
    const progressCheck = await query<{ kode_satker: string | null }>(
      `select coalesce(a.kode_satker, ai.source_kode_satker) as kode_satker
       from issue_progress ip
       join asset_issues ai on ip.issue_id = ai.id
       left join assets a on ai.asset_id = a.id and coalesce(a.is_deleted, 0) = 0
       where ip.id = $1`,
      [id]
    );
    if (!progressCheck.rows.length || !sameSatker(progressCheck.rows[0].kode_satker, auth.user.kode_satker)) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki hak akses untuk menghapus progres ini.' },
        { status: 403 }
      );
    }
  }

  const existingProgRes = await query<{ issue_id: number | null; status: string | null }>(
    'select issue_id, status from issue_progress where id = $1',
    [id]
  );
  const existingProg = existingProgRes.rows[0] ?? null;

  await deleteIssueProgressFromDb(id);
  invalidateMvpCache();

  await recordActivityLog({
    actor: auth.user,
    action: 'DELETE',
    module: 'PROGRES_MASALAH',
    entityId: id,
    description: `Menghapus progres #${id}${existingProg?.issue_id ? ` pada permasalahan #${existingProg.issue_id}` : ''}`,
    metadata: {
      progress_id: id,
      issue_id: existingProg?.issue_id ?? null,
      status: existingProg?.status ?? null,
    },
    request,
  });

  return NextResponse.json({ success: true, mode: 'postgres' });
}

