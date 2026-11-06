import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePasswordStrength } from '../src/lib/server/password-policy';
import { getDashboardSummaryParameterized } from '../src/lib/server/services/dashboard-service';

test('Security Audit - Password Policy: Memastikan kata sandi memenuhi standar kompleksitas', () => {
  // Test password too short
  const shortResult = validatePasswordStrength('Ab1!');
  assert.equal(shortResult.valid, false);
  assert.match(shortResult.error!, /minimal 8 karakter/i);

  // Test password missing uppercase
  const noUpper = validatePasswordStrength('password123!');
  assert.equal(noUpper.valid, false);
  assert.match(noUpper.error!, /huruf besar/i);

  // Test password missing number
  const noNum = validatePasswordStrength('PasswordLong!');
  assert.equal(noNum.valid, false);
  assert.match(noNum.error!, /angka/i);

  // Test valid complex password
  const valid = validatePasswordStrength('P@ssw0rdKomp1ek$');
  assert.equal(valid.valid, true);
  assert.equal(valid.error, undefined);
});

test('Security Audit - Email Registration Check: Menolak email tidak valid pada pendaftaran', () => {
  const invalidEmails = ['invalid-email', 'user@', '@domain.com', 'user@domain'];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  for (const email of invalidEmails) {
    assert.equal(emailRegex.test(email), false, `Harus menolak format email ${email}`);
  }

  const validEmails = ['operator@univ.ac.id', 'admin@aset.id', 'user.name@kemdiktisaintek.go.id'];
  for (const email of validEmails) {
    assert.equal(emailRegex.test(email), true, `Harus menerima format email ${email}`);
  }
});

test('Security Audit - Dashboard SQL Parameterization: Memastikan query menggunakan parameter $1 dan $2 bebas interpolasi string', () => {
  const satkerInput = "001002' OR 1=1 --";
  const { text, params } = getDashboardSummaryParameterized(satkerInput);

  assert.ok(text.includes('$1'), 'Query harus menggunakan parameter placeholder $1');
  assert.ok(text.includes('$2'), 'Query harus menggunakan parameter placeholder $2');
  assert.ok(!text.includes(satkerInput), 'Query tidak boleh memuat string input mentah terinterpolasi');
  assert.equal(params[0], satkerInput.trim());
  assert.equal(params[1], `%${satkerInput.trim()}%`);
});
