import { NextResponse } from 'next/server';
import { clearSessionCookie, getSessionUser } from '@/lib/server/session';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { recordActivityLog } from '@/lib/server/local-repository';

export async function POST(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const user = await getSessionUser();
  await clearSessionCookie();

  if (user) {
    await recordActivityLog({
      actor: user,
      action: 'LOGOUT',
      module: 'AUTH',
      entityId: user.id,
      description: `${user.full_name} keluar (logout) dari aplikasi`,
      request,
    });
  }

  return NextResponse.json({ ok: true });
}
