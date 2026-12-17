import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/session';
import { canManageUsers } from '@/lib/auth';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { validatePasswordStrength } from '@/lib/server/password-policy';
import { hashPassword } from '@/lib/server/password';
import { query } from '@/lib/server/db';
import { recordActivityLog } from '@/lib/server/local-repository';

export async function POST(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const actor = await getSessionUser();
  if (!actor) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageUsers(actor.role)) {
    return NextResponse.json(
      { error: 'Forbidden. Hanya Superadmin yang dapat mengubah password akun Satuan Kerja.' },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      userId?: string;
      kodeSatker?: string;
      namaSatker?: string;
      newPassword?: string;
      confirmPassword?: string;
    } | null;

    const userId = body?.userId?.trim() || '';
    const newPassword = body?.newPassword || '';
    const confirmPassword = body?.confirmPassword || '';

    if (!userId) {
      return NextResponse.json({ error: 'Akun user target wajib dipilih.' }, { status: 400 });
    }
    if (!newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: 'Password baru dan konfirmasi password wajib diisi.' },
        { status: 400 }
      );
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'Konfirmasi password tidak cocok dengan password baru.' },
        { status: 400 }
      );
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.error }, { status: 400 });
    }

    const existing = await query<{
      id: string;
      full_name: string;
      email: string;
      kode_satker: string | null;
      university_name: string | null;
    }>(
      'select id, full_name, email, kode_satker, university_name from profiles where id = $1 limit 1',
      [userId]
    );

    const target = existing.rows[0];
    if (!target) {
      return NextResponse.json({ error: 'Akun user tidak ditemukan.' }, { status: 404 });
    }

    const passwordHash = hashPassword(newPassword);
    await query(
      'update profiles set password_hash = $2, updated_at = now() where id = $1',
      [target.id, passwordHash]
    );

    await recordActivityLog({
      actor,
      action: 'CHANGE_PASSWORD',
      module: 'SATKER',
      entityId: target.id,
      description: `Mengubah password akun ${target.full_name} (${target.email}) pada Satker ${body?.kodeSatker || target.kode_satker || '-'}`,
      metadata: {
        target_user_id: target.id,
        target_email: target.email,
        kode_satker: body?.kodeSatker || target.kode_satker || null,
        nama_satker: body?.namaSatker || target.university_name || null,
      },
      request,
    });

    return NextResponse.json({
      success: true,
      message: `Password untuk ${target.full_name} (${target.email}) berhasil diperbarui.`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal mengubah password akun.' },
      { status: 500 }
    );
  }
}
