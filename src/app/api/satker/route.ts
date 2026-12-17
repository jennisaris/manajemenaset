import { NextResponse } from 'next/server';
import {
  createSatkerInDb,
  deleteSatkerFromDb,
  getSatkerListFromDb,
  recordActivityLog,
  updateSatkerInDb,
} from '@/lib/server/local-repository';
import { getSessionUser } from '@/lib/server/session';
import { canManageUsers } from '@/lib/auth';
import { requireCsrf } from '@/lib/server/csrf-guard';

async function requireSuperadmin() {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!canManageUsers(user.role)) {
    return {
      error: NextResponse.json(
        { error: 'Forbidden. Manajemen Satuan Kerja hanya dapat diakses oleh Superadmin.' },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export async function GET() {
  try {
    const data = await getSatkerListFromDb();
    return NextResponse.json({ data });
  } catch (err) {
    console.error('API GET /api/satker error:', err);
    return NextResponse.json({ error: 'Gagal mengambil data Satker' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json().catch(() => null)) as {
      kode_satker?: string;
      nama_satker?: string;
      unit_utama?: string | null;
    } | null;

    const kodeSatker = body?.kode_satker?.trim() || '';
    const namaSatker = body?.nama_satker?.trim() || '';
    const unitUtama = body?.unit_utama?.trim() || null;

    if (!kodeSatker || !namaSatker) {
      return NextResponse.json(
        { error: 'Kode Satker dan Nama Satuan Kerja wajib diisi.' },
        { status: 400 }
      );
    }

    const created = await createSatkerInDb({
      kode_satker: kodeSatker,
      nama_satker: namaSatker,
      unit_utama: unitUtama,
    });

    await recordActivityLog({
      actor: auth.user,
      action: 'CREATE',
      module: 'SATKER',
      entityId: created.id,
      description: `Menambahkan Satuan Kerja [${created.kode_satker}] ${created.nama_satker}`,
      metadata: {
        satker_id: created.id,
        kode_satker: created.kode_satker,
        nama_satker: created.nama_satker,
        unit_utama: created.unit_utama ?? null,
      },
      request,
    });

    return NextResponse.json({ data: created, message: 'Satuan Kerja berhasil ditambahkan.' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal menambahkan Satuan Kerja.';
    const isDuplicate = msg.toLowerCase().includes('unique') || msg.toLowerCase().includes('duplicate');
    return NextResponse.json(
      { error: isDuplicate ? 'Kode Satker sudah terdaftar di database.' : msg },
      { status: isDuplicate ? 409 : 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const body = (await request.json().catch(() => null)) as {
      id?: number;
      kode_satker?: string;
      nama_satker?: string;
      unit_utama?: string | null;
    } | null;

    const id = Number(body?.id);
    const kodeSatker = body?.kode_satker?.trim() || '';
    const namaSatker = body?.nama_satker?.trim() || '';
    const unitUtama = body?.unit_utama?.trim() || null;

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'ID Satker tidak valid.' }, { status: 400 });
    }
    if (!kodeSatker || !namaSatker) {
      return NextResponse.json(
        { error: 'Kode Satker dan Nama Satuan Kerja wajib diisi.' },
        { status: 400 }
      );
    }

    const updated = await updateSatkerInDb({
      id,
      kode_satker: kodeSatker,
      nama_satker: namaSatker,
      unit_utama: unitUtama,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Satuan Kerja tidak ditemukan.' }, { status: 404 });
    }

    await recordActivityLog({
      actor: auth.user,
      action: 'UPDATE',
      module: 'SATKER',
      entityId: updated.id,
      description: `Memperbarui Satuan Kerja [${updated.kode_satker}] ${updated.nama_satker}`,
      metadata: {
        satker_id: updated.id,
        kode_satker: updated.kode_satker,
        nama_satker: updated.nama_satker,
        unit_utama: updated.unit_utama ?? null,
      },
      request,
    });

    return NextResponse.json({ data: updated, message: 'Satuan Kerja berhasil diperbarui.' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui Satuan Kerja.';
    const isDuplicate = msg.toLowerCase().includes('unique') || msg.toLowerCase().includes('duplicate');
    return NextResponse.json(
      { error: isDuplicate ? 'Kode Satker sudah digunakan oleh Satker lain.' : msg },
      { status: isDuplicate ? 409 : 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const url = new URL(request.url);
    const id = Number(url.searchParams.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'ID Satker wajib diisi.' }, { status: 400 });
    }

    const deleted = await deleteSatkerFromDb(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Satuan Kerja tidak ditemukan.' }, { status: 404 });
    }

    await recordActivityLog({
      actor: auth.user,
      action: 'DELETE',
      module: 'SATKER',
      entityId: id,
      description: `Menghapus Satuan Kerja [${deleted.kode_satker}] ${deleted.nama_satker}`,
      metadata: {
        satker_id: id,
        kode_satker: deleted.kode_satker,
        nama_satker: deleted.nama_satker,
      },
      request,
    });

    return NextResponse.json({ success: true, message: 'Satuan Kerja berhasil dihapus.' });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal menghapus Satuan Kerja.' },
      { status: 500 }
    );
  }
}
