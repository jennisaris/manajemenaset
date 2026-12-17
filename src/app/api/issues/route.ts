import { NextResponse } from 'next/server';
import { deleteIssueFromDb, upsertIssueToDb, invalidateMvpCache, recordActivityLog } from '@/lib/server/local-repository';
import { query } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { canManageAssets } from '@/lib/auth';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import type { AssetIssue } from '@/lib/types';

function sameSatker(left: string | null | undefined, right: string | null | undefined) {
  if (!left || !right) return false;
  return left === right || extract6DigitKodeSatker(left) === extract6DigitKodeSatker(right);
}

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
  const { issue, isNew } = await request.json() as { issue: AssetIssue; isNew?: boolean };

  if (auth.user.role === 'Operator Kampus') {
    if (!auth.user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }
    if (issue.asset_id !== null && issue.asset_id !== undefined && Number(issue.asset_id) > 0) {
      const assetCheck = await query<{ kode_satker: string }>(
        'select kode_satker from assets where id = $1 and coalesce(is_deleted, 0) = 0',
        [issue.asset_id]
      );
      if (!assetCheck.rows.length || !sameSatker(assetCheck.rows[0].kode_satker, auth.user.kode_satker)) {
        return NextResponse.json(
          { error: 'Anda tidak memiliki hak akses untuk mencatat atau mengubah permasalahan pada aset kampus lain.' },
          { status: 403 }
        );
      }
    } else if (!sameSatker(issue.source_kode_satker, auth.user.kode_satker)) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki hak akses untuk mencatat atau mengubah permasalahan pada Satker lain.' },
        { status: 403 }
      );
    }
  }

  const isCreate = Boolean(isNew) || !issue.id || Number(issue.id) <= 0;
  const savedIssue = await upsertIssueToDb(issue, isNew);
  invalidateMvpCache();

  await recordActivityLog({
    actor: auth.user,
    action: isCreate ? 'CREATE' : 'UPDATE',
    module: 'PERMASALAHAN',
    entityId: savedIssue.id,
    description: `${isCreate ? 'Menambahkan' : 'Memperbarui'} permasalahan aset "${savedIssue.issue_title}" (${savedIssue.issue_type}, status: ${savedIssue.status})`,
    metadata: {
      issue_id: savedIssue.id,
      asset_id: savedIssue.asset_id ?? null,
      issue_title: savedIssue.issue_title,
      issue_type: savedIssue.issue_type,
      priority: savedIssue.priority,
      status: savedIssue.status,
      source_kode_satker: savedIssue.source_kode_satker ?? null,
    },
    request,
  });

  return NextResponse.json({ issue: savedIssue, mode: 'postgres' });
}

export async function DELETE(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireManager();
  if (auth.error) return auth.error;
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Issue id wajib diisi.' }, { status: 400 });

  if (auth.user.role === 'Operator Kampus') {
    if (!auth.user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }
    const issueCheck = await query<{ kode_satker: string | null }>(
      `select coalesce(a.kode_satker, ai.source_kode_satker) as kode_satker
       from asset_issues ai
       left join assets a on ai.asset_id = a.id and coalesce(a.is_deleted, 0) = 0
       where ai.id = $1`,
      [id]
    );
    if (!issueCheck.rows.length || !sameSatker(issueCheck.rows[0].kode_satker, auth.user.kode_satker)) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki hak akses untuk menghapus permasalahan pada aset ini.' },
        { status: 403 }
      );
    }
  }

  const existingIssueRes = await query<{
    issue_title: string | null;
    issue_type: string | null;
    asset_id: number | null;
    source_kode_satker: string | null;
  }>('select issue_title, issue_type, asset_id, source_kode_satker from asset_issues where id = $1', [id]);
  const existingIssue = existingIssueRes.rows[0] ?? null;

  await deleteIssueFromDb(id);
  invalidateMvpCache();

  await recordActivityLog({
    actor: auth.user,
    action: 'DELETE',
    module: 'PERMASALAHAN',
    entityId: id,
    description: `Menghapus permasalahan aset "${existingIssue?.issue_title ?? `#${id}`}"`,
    metadata: {
      issue_id: id,
      asset_id: existingIssue?.asset_id ?? null,
      issue_type: existingIssue?.issue_type ?? null,
      source_kode_satker: existingIssue?.source_kode_satker ?? null,
    },
    request,
  });

  return NextResponse.json({ mode: 'postgres' });
}
