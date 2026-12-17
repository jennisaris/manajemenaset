import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const KEY_DOMAIN = 'smart-dikti:kib-url-encryption:v1';

type KibTokenPayload = {
  v: 1;
  scope: 'kib';
  id: number;
};

function deriveKey(secret: string): Buffer {
  return createHash('sha256').update(`${KEY_DOMAIN}:${secret}`).digest();
}

export function encryptKibAssetIdWithSecret(assetId: number, secret: string): string {
  if (!Number.isInteger(assetId) || assetId <= 0) {
    throw new Error('Asset ID harus berupa bilangan bulat positif.');
  }
  const key = deriveKey(secret);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const payload: KibTokenPayload = { v: 1, scope: 'kib', id: assetId };
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString('base64url');
}

export function decryptKibAssetIdWithSecret(token: string, secret: string): number | null {
  if (!token || typeof token !== 'string') return null;
  const trimmed = token.trim();
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) return null;

  try {
    const raw = Buffer.from(trimmed, 'base64url');
    if (raw.length <= IV_LENGTH + AUTH_TAG_LENGTH) return null;

    const iv = raw.subarray(0, IV_LENGTH);
    const authTag = raw.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const ciphertext = raw.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

    const key = deriveKey(secret);
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as Partial<KibTokenPayload>;

    if (
      parsed.v !== 1 ||
      parsed.scope !== 'kib' ||
      typeof parsed.id !== 'number' ||
      !Number.isInteger(parsed.id) ||
      parsed.id <= 0
    ) {
      return null;
    }

    return parsed.id;
  } catch {
    return null;
  }
}

export type KibBmnCategory = 'alat_angkutan' | 'khusus_tik' | 'non_tik';

const VALID_BMN_CATEGORIES = new Set<string>(['alat_angkutan', 'khusus_tik', 'non_tik']);

type KibBmnTokenPayload = {
  v: 1;
  scope: 'kib-bmn';
  id: number;
  category: KibBmnCategory;
};

export function encryptKibBmnWithSecret(id: number, category: KibBmnCategory, secret: string): string {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('BMN item ID harus berupa bilangan bulat positif.');
  }
  if (!VALID_BMN_CATEGORIES.has(category)) {
    throw new Error('Kategori BMN tidak valid.');
  }
  const key = deriveKey(secret);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const payload: KibBmnTokenPayload = { v: 1, scope: 'kib-bmn', id, category };
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString('base64url');
}

export function decryptKibBmnWithSecret(
  token: string,
  secret: string
): { id: number; category: KibBmnCategory } | null {
  if (!token || typeof token !== 'string') return null;
  const trimmed = token.trim();
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) return null;

  try {
    const raw = Buffer.from(trimmed, 'base64url');
    if (raw.length <= IV_LENGTH + AUTH_TAG_LENGTH) return null;

    const iv = raw.subarray(0, IV_LENGTH);
    const authTag = raw.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const ciphertext = raw.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

    const key = deriveKey(secret);
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as Partial<KibBmnTokenPayload>;

    if (
      parsed.v !== 1 ||
      parsed.scope !== 'kib-bmn' ||
      typeof parsed.id !== 'number' ||
      !Number.isInteger(parsed.id) ||
      parsed.id <= 0 ||
      typeof parsed.category !== 'string' ||
      !VALID_BMN_CATEGORIES.has(parsed.category)
    ) {
      return null;
    }

    return { id: parsed.id, category: parsed.category as KibBmnCategory };
  } catch {
    return null;
  }
}
