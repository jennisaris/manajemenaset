import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/session';
import { canManageUsers } from '@/lib/auth';
import {
  fetchPendingUsers,
  fetchAllUsers,
  approveUser,
  rejectUser,
  adminCreateUser,
  adminUpdateUser,
  adminDeleteUser,
} from '@/lib/server/services/user-service';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { recordActivityLog } from '@/lib/server/local-repository';
import type { UserRole, UserStatus } from '@/lib/types';

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!canManageUsers(user.role)) return { error: NextResponse.json({ error: 'Forbidden. Membutuhkan role Administrator.' }, { status: 403 }) };
  return { user };
}

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const statusFilter = url.searchParams.get('status');

  if (statusFilter === 'pending') {
    const pendingUsers = await fetchPendingUsers();
    return NextResponse.json({ users: pendingUsers });
  }

  const allUsers = await fetchAllUsers();
  return NextResponse.json({ users: allUsers });
}

export async function POST(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await request.json() as {
      userId?: string;
      id?: string;
      action?: 'approve' | 'reject' | 'create';
      full_name?: string;
      email?: string;
      password?: string;
      role_name?: UserRole;
      campus_name?: string;
      status?: UserStatus;
      rejection_reason?: string;
    };

    if (body.action === 'approve') {
      const targetId = body.userId || body.id;
      if (!targetId) return NextResponse.json({ error: 'userId wajib diisi untuk approve.' }, { status: 400 });
      const roleName = body.role_name ?? 'Operator Kampus';
      const updatedUser = await approveUser(targetId, roleName, body.campus_name);
      await recordActivityLog({
        actor: auth.user,
        action: 'APPROVE',
        module: 'USER_MANAGEMENT',
        entityId: targetId,
        description: `Menyetujui pendaftaran user ${updatedUser.full_name} (${updatedUser.email}) sebagai ${roleName}`,
        metadata: {
          target_user_id: targetId,
          target_email: updatedUser.email,
          assigned_role: roleName,
          campus_name: body.campus_name ?? updatedUser.university_name ?? null,
        },
        request,
      });
      return NextResponse.json({ message: `User ${updatedUser.full_name} berhasil disetujui.`, user: updatedUser });
    }

    if (body.action === 'reject') {
      const targetId = body.userId || body.id;
      if (!targetId) return NextResponse.json({ error: 'userId wajib diisi untuk reject.' }, { status: 400 });
      const updatedUser = await rejectUser(targetId, body.rejection_reason);
      await recordActivityLog({
        actor: auth.user,
        action: 'REJECT',
        module: 'USER_MANAGEMENT',
        entityId: targetId,
        description: `Menolak pendaftaran user ${updatedUser.full_name} (${updatedUser.email})`,
        metadata: {
          target_user_id: targetId,
          target_email: updatedUser.email,
          rejection_reason: body.rejection_reason ?? null,
        },
        request,
      });
      return NextResponse.json({ message: `Pendaftaran ${updatedUser.full_name} berhasil ditolak.`, user: updatedUser });
    }

    // Direct create user
    if (!body.full_name?.trim() || !body.email?.trim()) {
      return NextResponse.json({ error: 'Nama lengkap dan email wajib diisi.' }, { status: 400 });
    }

    const newUser = await adminCreateUser({
      full_name: body.full_name.trim(),
      email: body.email.trim(),
      password: body.password,
      role_name: body.role_name ?? 'Operator Kampus',
      campus_name: body.campus_name ?? null,
      status: body.status ?? 'aktif',
    });

    await recordActivityLog({
      actor: auth.user,
      action: 'CREATE',
      module: 'USER_MANAGEMENT',
      entityId: newUser.id,
      description: `Menambahkan user baru ${newUser.full_name} (${newUser.email}) dengan role ${newUser.role_name}`,
      metadata: {
        target_user_id: newUser.id,
        target_email: newUser.email,
        role_name: newUser.role_name,
        status: newUser.status,
      },
      request,
    });

    return NextResponse.json({ message: `User ${newUser.full_name} berhasil dibuat.`, user: newUser });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Gagal memproses permintaan.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = await request.json() as {
      id: string;
      full_name?: string;
      email?: string;
      role_name?: UserRole;
      campus_name?: string | null;
      status?: UserStatus;
    };

    if (!body.id) {
      return NextResponse.json({ error: 'ID user wajib diisi.' }, { status: 400 });
    }

    const updated = await adminUpdateUser(body);
    await recordActivityLog({
      actor: auth.user,
      action: 'UPDATE',
      module: 'USER_MANAGEMENT',
      entityId: body.id,
      description: `Memperbarui profil/role user ${updated.full_name} (${updated.email})`,
      metadata: {
        target_user_id: body.id,
        target_email: updated.email,
        role_name: updated.role_name,
        status: updated.status,
      },
      request,
    });
    return NextResponse.json({ message: `User ${updated.full_name} berhasil diperbarui.`, user: updated });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Gagal memperbarui user.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID user wajib diisi.' }, { status: 400 });
    }

    // Prevent self-deletion
    if (auth.user.id === id) {
      return NextResponse.json({ error: 'Tidak dapat menghapus akun Anda sendiri yang sedang aktif.' }, { status: 400 });
    }

    const success = await adminDeleteUser(id);
    if (!success) {
      return NextResponse.json({ error: 'User tidak ditemukan atau gagal dihapus.' }, { status: 404 });
    }

    await recordActivityLog({
      actor: auth.user,
      action: 'DELETE',
      module: 'USER_MANAGEMENT',
      entityId: id,
      description: `Menghapus user dengan ID ${id}`,
      metadata: { target_user_id: id },
      request,
    });

    return NextResponse.json({ success: true, message: 'User berhasil dihapus dari sistem.' });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Gagal menghapus user.' }, { status: 500 });
  }
}
