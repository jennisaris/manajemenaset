import 'server-only';
import { requireAuthSecret } from '@/lib/backend-config';
import {
  decryptKibAssetIdWithSecret,
  decryptKibBmnWithSecret,
  encryptKibAssetIdWithSecret,
  encryptKibBmnWithSecret,
  type KibBmnCategory,
} from '@/lib/kib-crypto';

export function encryptKibAssetId(assetId: number): string {
  return encryptKibAssetIdWithSecret(assetId, requireAuthSecret());
}

export function decryptKibAssetId(token: string): number | null {
  return decryptKibAssetIdWithSecret(token, requireAuthSecret());
}

export function encryptKibBmnToken(id: number, category: KibBmnCategory): string {
  return encryptKibBmnWithSecret(id, category, requireAuthSecret());
}

export function decryptKibBmnToken(token: string): { id: number; category: KibBmnCategory } | null {
  return decryptKibBmnWithSecret(token, requireAuthSecret());
}
