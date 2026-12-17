import { NextResponse } from 'next/server';
import { getBmnItemByIdFromDb } from '@/lib/server/local-repository';
import { encryptKibBmnToken } from '@/lib/server/kib-token';
import { getSessionUser } from '@/lib/server/session';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import type { BmnCategoryType } from '@/lib/types';

const VALID_CATEGORIES = new Set<string>(['alat_angkutan', 'khusus_tik', 'non_tik']);

function sameSatker(left: string | null | undefined, right: string | null | undefined) {
  if (!left || !right) return false;
  return left === right || extract6DigitKodeSatker(left) === extract6DigitKodeSatker(right);
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(request.url);
  const category = url.searchParams.get('category') ?? '';
  const id = Number(url.searchParams.get('id'));

  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json({ error: 'Kategori BMN tidak valid.' }, { status: 400 });
  }
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'ID barang BMN tidak valid.' }, { status: 400 });
  }

  const typedCategory = category as BmnCategoryType;
  const item = await getBmnItemByIdFromDb(typedCategory, id);
  if (!item) {
    return NextResponse.json({ error: 'Data barang BMN tidak ditemukan.' }, { status: 404 });
  }

  if (user.role === 'Operator Kampus') {
    const allowedByCode = user.kode_satker && sameSatker(item.kode_satker, user.kode_satker);
    const allowedByName =
      user.university_name &&
      item.nama_satker &&
      item.nama_satker.toLowerCase() === user.university_name.toLowerCase();
    if (!allowedByCode && !allowedByName) {
      return NextResponse.json({ error: 'Anda tidak memiliki hak akses untuk mencetak KIB barang ini.' }, { status: 403 });
    }
  }

  const token = encryptKibBmnToken(id, typedCategory);
  return NextResponse.json({
    token,
    url: `/kib/bmn/${token}`,
  });
}
