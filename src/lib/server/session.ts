import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { requireAuthSecret } from '@/lib/backend-config';
import { generateCsrfToken } from '@/lib/server/csrf';
import { query } from '@/lib/server/db';
import type { UserRole } from '@/lib/types';

export type SessionUser = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  university_name: string | null;
  kode_satker?: string | null;
  status: 'aktif' | 'nonaktif';
  sessionIssuedAt?: number;
};

type SessionPayload = SessionUser & { exp: number; nonce: string; iat: number };

const cookieName = 'aset_session';
const maxAgeSeconds = 60 * 60 * 8;
const secureCookie = process.env.SESSION_COOKIE_SECURE === 'false' ? false : process.env.NODE_ENV === 'production' || process.env.SESSION_COOKIE_SECURE === 'true';

function b64url(input: Buffer | string) {
  return Buffer.from(input).toString('base64url');
}

function sign(data: string) {
  return createHmac('sha256', requireAuthSecret()).update(data).digest('base64url');
}

export function createSessionToken(user: SessionUser) {
  const payload: SessionPayload = {
    ...user,
    iat: Date.now(),
    exp: Math.floor(Date.now() / 1000) + maxAgeSeconds,
    nonce: randomBytes(12).toString('base64url'),
  };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

export function parseSessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  const expected = sign(body);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return {
    id: payload.id,
    email: payload.email,
    full_name: payload.full_name,
    role: payload.role,
    university_name: payload.university_name,
    kode_satker: payload.kode_satker ?? null,
    status: payload.status,
    sessionIssuedAt: payload.iat,
  };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const user = parseSessionToken(store.get(cookieName)?.value);
  if (!user || !user.sessionIssuedAt) return null;

  const current = await query<{ status: string; updated_at: string }>(
    'select status, updated_at from profiles where id = $1 limit 1',
    [user.id]
  );
  const profile = current.rows[0];
  if (!profile || profile.status !== 'aktif') return null;
  if (new Date(profile.updated_at).getTime() > user.sessionIssuedAt) return null;
  return user;
}

export async function setSessionCookie(user: SessionUser) {
  const store = await cookies();
  const csrfToken = generateCsrfToken();
  store.set(cookieName, createSessionToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie,
    path: '/',
    maxAge: maxAgeSeconds,
  });
  // CSRF token in a readable cookie (needed by client JS to send as header)
  store.set('csrf_token', csrfToken, {
    httpOnly: false,
    sameSite: 'strict',
    secure: secureCookie,
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(cookieName, '', { httpOnly: true, sameSite: 'lax', secure: secureCookie, path: '/', maxAge: 0 });
  store.set('csrf_token', '', { httpOnly: false, sameSite: 'strict', secure: secureCookie, path: '/', maxAge: 0 });
}
