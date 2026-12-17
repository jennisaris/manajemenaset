import { NextResponse } from 'next/server';
import { query } from '@/lib/server/db';
import { encryptKibAssetId } from '@/lib/server/kib-token';
import { getSessionUser } from '@/lib/server/session';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';

function sameSatker(left: string | null | undefined, right: string | null | undefined) {
  if (!left || !right) return false;
  return left === right || extract6DigitKodeSatker(left) === extract6DigitKodeSatker(right);
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawId = new URL(request.url).searchParams.get('id');
  const assetId = Number(rawId);
  if (!Number.isInteger(assetId) || assetId <= 0) {
    return NextResponse.json({ error: 'ID aset tidak valid.' }, { status: 400 });
  }

  const { rows } = await query<{ id: number; kode_satker: string | null }>(
    'select id, kode_satker from assets where id = $1 and coalesce(is_deleted, 0) = 0 limit 1',
    [assetId]
  );

  const asset = rows[0];
  if (!asset) {
    return NextResponse.json({ error: 'Aset tidak ditemukan.' }, { status: 404 });
  }

  if (user.role === 'Operator Kampus') {
    if (!user.kode_satker || !sameSatker(asset.kode_satker, user.kode_satker)) {
      return NextResponse.json({ error: 'Anda tidak memiliki hak akses untuk mencetak KIB aset ini.' }, { status: 403 });
    }
  }

  const token = encryptKibAssetId(assetId);
  return NextResponse.json({
    token,
    url: `/kib/${token}`,
  });
}
