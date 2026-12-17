import { NextResponse } from 'next/server';
import {
  deleteBmnAssetFromDb,
  getBmnAssetsFromDb,
  getBmnItemByIdFromDb,
  upsertBmnAssetToDb,
  recordActivityLog,
} from '@/lib/server/local-repository';
import { getSessionUser } from '@/lib/server/session';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { canManageAssets } from '@/lib/auth';
import type { BmnAssetItem, BmnCategoryType } from '@/lib/types';

const validCategories: BmnCategoryType[] = ['alat_angkutan', 'khusus_tik', 'non_tik'];

const categoryLabels: Record<BmnCategoryType, string> = {
  alat_angkutan: 'Alat Angkut Bermotor',
  khusus_tik: 'Mesin Khusus TIK',
  non_tik: 'Mesin Peralatan Non TIK',
};

function resolveCategory(cat: string): BmnCategoryType | null {
  const normalized = cat.toLowerCase().replace(/-/g, '_');
  if (validCategories.includes(normalized as BmnCategoryType)) {
    return normalized as BmnCategoryType;
  }
  return null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  try {
    const resolvedParams = await params;
    const category = resolveCategory(resolvedParams.category);
    if (!category) {
      return NextResponse.json({ error: 'Kategori BMN tidak valid.' }, { status: 400 });
    }

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (user.role === 'Operator Kampus') {
      if (!user.kode_satker) {
        return NextResponse.json({ data: [] });
      }
      const data = await getBmnAssetsFromDb(category, user.kode_satker, user.university_name);
      return NextResponse.json({ data });
    }

    const data = await getBmnAssetsFromDb(category);
    return NextResponse.json({ data });
  } catch (err) {
    console.error('API GET /api/bmn error:', err);
    return NextResponse.json({ error: 'Gagal mengambil data BMN.' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  try {
    const csrfError = await requireCsrf();
    if (csrfError) return csrfError;

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!canManageAssets(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const resolvedParams = await params;
    const category = resolveCategory(resolvedParams.category);
    if (!category) {
      return NextResponse.json({ error: 'Kategori BMN tidak valid.' }, { status: 400 });
    }

    const body = (await request.json()) as Partial<BmnAssetItem>;
    if (!body.nama_barang) {
      return NextResponse.json({ error: 'Nama barang wajib diisi.' }, { status: 400 });
    }

    let operatorKodeSatker: string | undefined = undefined;
    if (user.role === 'Operator Kampus') {
      if (!user.kode_satker) {
        return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
      }
      operatorKodeSatker = user.kode_satker;
      body.kode_satker = user.kode_satker;
      if (user.university_name) body.nama_satker = user.university_name;
    }

    const isUpdate = Boolean(body.id && Number(body.id) > 0);
    const saved = await upsertBmnAssetToDb(category, body, operatorKodeSatker);

    await recordActivityLog({
      actor: user,
      action: isUpdate ? 'UPDATE' : 'CREATE',
      module: 'BMN',
      entityId: saved.id,
      description: `${isUpdate ? 'Memperbarui' : 'Menambahkan'} barang ${categoryLabels[category]} "${saved.nama_barang}"${saved.kode_barang ? ` (Kode ${saved.kode_barang} NUP ${saved.nup ?? '-'})` : ''}`,
      metadata: {
        category,
        bmn_id: saved.id,
        nama_barang: saved.nama_barang,
        kode_barang: saved.kode_barang ?? null,
        nup: saved.nup ?? null,
        kode_satker: saved.kode_satker ?? null,
        nama_satker: saved.nama_satker ?? null,
      },
      request,
    });

    return NextResponse.json({ data: saved });
  } catch (err: any) {
    console.error('API POST /api/bmn error:', err);
    return NextResponse.json({ error: err.message || 'Gagal menyimpan data BMN.' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  return POST(request, { params });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  try {
    const csrfError = await requireCsrf();
    if (csrfError) return csrfError;

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!canManageAssets(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const resolvedParams = await params;
    const category = resolveCategory(resolvedParams.category);
    if (!category) {
      return NextResponse.json({ error: 'Kategori BMN tidak valid.' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const idParam = searchParams.get('id');
    if (!idParam) {
      return NextResponse.json({ error: 'ID BMN wajib diberikan.' }, { status: 400 });
    }

    const id = parseInt(idParam, 10);
    const operatorKodeSatker = user.role === 'Operator Kampus' ? (user.kode_satker || null) : null;
    if (user.role === 'Operator Kampus' && !user.kode_satker) {
      return NextResponse.json({ error: 'Akun Operator Kampus tidak memiliki kode satker valid.' }, { status: 403 });
    }

    const existingBmn = await getBmnItemByIdFromDb(category, id);
    const success = await deleteBmnAssetFromDb(category, id, operatorKodeSatker);
    if (!success) {
      return NextResponse.json({ error: 'Aset BMN tidak ditemukan atau Anda tidak memiliki akses untuk menghapus aset ini.' }, { status: 404 });
    }

    await recordActivityLog({
      actor: user,
      action: 'DELETE',
      module: 'BMN',
      entityId: id,
      description: `Menghapus barang ${categoryLabels[category]} "${existingBmn?.nama_barang ?? `#${id}`}"${existingBmn?.kode_barang ? ` (Kode ${existingBmn.kode_barang} NUP ${existingBmn.nup ?? '-'})` : ''}`,
      metadata: {
        category,
        bmn_id: id,
        nama_barang: existingBmn?.nama_barang ?? null,
        kode_barang: existingBmn?.kode_barang ?? null,
        nup: existingBmn?.nup ?? null,
        kode_satker: existingBmn?.kode_satker ?? null,
      },
      request,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('API DELETE /api/bmn error:', err);
    return NextResponse.json({ error: 'Gagal menghapus data BMN.' }, { status: 500 });
  }
}
