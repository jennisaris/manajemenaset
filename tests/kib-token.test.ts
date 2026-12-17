import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decryptKibAssetIdWithSecret,
  decryptKibBmnWithSecret,
  encryptKibAssetIdWithSecret,
  encryptKibBmnWithSecret,
} from '../src/lib/kib-crypto';

const TEST_SECRET = 'test-auth-secret-minimum-24-characters-long';

test('encryptKibAssetIdWithSecret and decryptKibAssetIdWithSecret round-trip cleanly', () => {
  const token = encryptKibAssetIdWithSecret(432, TEST_SECRET);
  assert.ok(token.length > 20);
  assert.notEqual(token, '432');
  assert.equal(decryptKibAssetIdWithSecret(token, TEST_SECRET), 432);
});

test('encryptKibAssetIdWithSecret produces distinct ciphertext tokens per call (random IV)', () => {
  const tokenA = encryptKibAssetIdWithSecret(1, TEST_SECRET);
  const tokenB = encryptKibAssetIdWithSecret(1, TEST_SECRET);
  assert.notEqual(tokenA, tokenB);
  assert.equal(decryptKibAssetIdWithSecret(tokenA, TEST_SECRET), 1);
  assert.equal(decryptKibAssetIdWithSecret(tokenB, TEST_SECRET), 1);
});

test('decryptKibAssetIdWithSecret rejects plain numeric IDs, tampered tokens, and wrong secrets', () => {
  assert.equal(decryptKibAssetIdWithSecret('1', TEST_SECRET), null);
  assert.equal(decryptKibAssetIdWithSecret('432', TEST_SECRET), null);

  const token = encryptKibAssetIdWithSecret(15, TEST_SECRET);
  const tampered = `${token.slice(0, -1)}${token.endsWith('A') ? 'B' : 'A'}`;
  assert.equal(decryptKibAssetIdWithSecret(tampered, TEST_SECRET), null);
  assert.equal(decryptKibAssetIdWithSecret(token, 'another-completely-different-secret-key'), null);
});

test('encryptKibBmnWithSecret and decryptKibBmnWithSecret round-trip and isolate scopes', () => {
  const bmnToken = encryptKibBmnWithSecret(25, 'khusus_tik', TEST_SECRET);
  assert.deepEqual(decryptKibBmnWithSecret(bmnToken, TEST_SECRET), { id: 25, category: 'khusus_tik' });

  // Cross-scope isolation: asset KIB token cannot be used on BMN route and vice versa
  const assetToken = encryptKibAssetIdWithSecret(25, TEST_SECRET);
  assert.equal(decryptKibBmnWithSecret(assetToken, TEST_SECRET), null);
  assert.equal(decryptKibAssetIdWithSecret(bmnToken, TEST_SECRET), null);
  assert.equal(decryptKibBmnWithSecret('25', TEST_SECRET), null);
});
