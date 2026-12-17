import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { canManageAssets } from '@/lib/auth';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { query } from '@/lib/server/db';
import {
  deleteAssetAttachmentInDb,
  invalidateMvpCache,
  renameAssetAttachmentInDb,
  recordActivityLog,
} from '@/lib/server/local-repository';
import { getSessionUser } from '@/lib/server/session';

async function safeUnlinkUploadedFile(relativeOrUrlPath: string | null | undefined) {
  if (!relativeOrUrlPath) return;
  const trimmed = relativeOrUrlPath.trim();
  if (!trimmed || trimmed.startsWith('http://') || trimmed.startsWith('https://')) return;
  const stripped = trimmed.startsWith('/uploads/') ? trimmed.slice('/uploads/'.length) : trimmed;
  const uploadRoot = path.resolve(process.cwd(), 'storage', 'uploads');
  const fullPath = path.resolve(uploadRoot, ...stripped.split('/'));
  const rel = path.relative(uploadRoot, fullPath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return;
  try {
    await unlink(fullPath);
  } catch {
    // Ignore ENOENT or unlink errors if file was already absent
  }
}

export async function PATCH(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageAssets(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await request.json().catch(() => null) as {
    assetId?: unknown;
    kind?: unknown;
    filePath?: unknown;
    newName?: unknown;
  } | null;

  const assetId = Number(body?.assetId);
  const kind = body?.kind;
  const filePath = typeof body?.filePath === 'string' ? body.filePath.trim() : '';
  const newName = typeof body?.newName === 'string' ? body.newName.trim() : '';

  if (!Number.isInteger(assetId) || assetId <= 0) {
    return NextResponse.json({ error: 'ID aset tidak valid.' }, { status: 400 });
  }
  if (kind !== 'photo' && kind !== 'document') {
    return NextResponse.json({ error: 'Jenis lampiran harus photo atau document.' }, { status: 400 });
  }
  if (!filePath) {
    return NextResponse.json({ error: 'Path lampiran wajib diisi.' }, { status: 400 });
  }
  if (!newName || newName.length > 200) {
    return NextResponse.json({ error: 'Nama baru wajib diisi (maksimal 200 karakter).' }, { status: 400 });
  }

  if (user.role === 'Operator Kampus') {
    if (!user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }
    const owned = await query(
      'select 1 from assets where id = $1 and kode_satker = $2 and coalesce(is_deleted, 0) = 0',
      [assetId, user.kode_satker]
    );
    if (owned.rowCount !== 1) {
      return NextResponse.json({ error: 'Anda tidak memiliki hak akses untuk mengubah lampiran aset Satker lain.' }, { status: 403 });
    }
  }

  const result = await renameAssetAttachmentInDb({ assetId, kind, filePath, newName });
  if (!result.updated) {
    return NextResponse.json({ error: 'Lampiran tidak ditemukan pada aset ini.' }, { status: 404 });
  }

  invalidateMvpCache();

  await recordActivityLog({
    actor: user,
    action: 'RENAME',
    module: 'LAMPIRAN',
    entityId: assetId,
    description: `Mengubah nama ${kind === 'photo' ? 'foto' : 'dokumen'} aset #${assetId} menjadi "${newName}"`,
    metadata: {
      asset_id: assetId,
      kind,
      file_path: filePath,
      new_name: newName,
    },
    request,
  });

  return NextResponse.json({
    kind,
    assetId,
    photo_paths: result.photo_paths,
    photo_urls: result.photo_urls,
    photo_names: result.photo_names,
    document_paths: result.document_paths,
    document_urls: result.document_urls,
    document_names: result.document_names,
  });
}

export async function DELETE(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageAssets(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await request.json().catch(() => null) as {
    assetId?: unknown;
    kind?: unknown;
    filePath?: unknown;
  } | null;

  const assetId = Number(body?.assetId);
  const kind = body?.kind;
  const filePath = typeof body?.filePath === 'string' ? body.filePath.trim() : '';

  if (!Number.isInteger(assetId) || assetId <= 0) {
    return NextResponse.json({ error: 'ID aset tidak valid.' }, { status: 400 });
  }
  if (kind !== 'photo' && kind !== 'document') {
    return NextResponse.json({ error: 'Jenis lampiran harus photo atau document.' }, { status: 400 });
  }
  if (!filePath) {
    return NextResponse.json({ error: 'Path lampiran wajib diisi.' }, { status: 400 });
  }

  if (user.role === 'Operator Kampus') {
    if (!user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }
    const owned = await query(
      'select 1 from assets where id = $1 and kode_satker = $2 and coalesce(is_deleted, 0) = 0',
      [assetId, user.kode_satker]
    );
    if (owned.rowCount !== 1) {
      return NextResponse.json({ error: 'Anda tidak memiliki hak akses untuk menghapus lampiran aset Satker lain.' }, { status: 403 });
    }
  }

  const result = await deleteAssetAttachmentInDb({ assetId, kind, filePath });
  if (!result.deleted) {
    return NextResponse.json({ error: 'Lampiran tidak ditemukan pada aset ini.' }, { status: 404 });
  }

  if (!result.stillReferencedElsewhere) {
    await safeUnlinkUploadedFile(result.removedPath ?? filePath);
  }

  invalidateMvpCache();

  await recordActivityLog({
    actor: user,
    action: 'DELETE',
    module: 'LAMPIRAN',
    entityId: assetId,
    description: `Menghapus ${kind === 'photo' ? 'foto' : 'dokumen'} aset #${assetId} (${result.removedPath ?? filePath})`,
    metadata: {
      asset_id: assetId,
      kind,
      file_path: result.removedPath ?? filePath,
    },
    request,
  });

  return NextResponse.json({
    kind,
    assetId,
    primary_photo_path: result.primary_photo_path,
    primary_photo_url: result.primary_photo_url,
    photo_paths: result.photo_paths,
    photo_urls: result.photo_urls,
    photo_names: result.photo_names,
    document_paths: result.document_paths,
    document_urls: result.document_urls,
    document_names: result.document_names,
  });
}
