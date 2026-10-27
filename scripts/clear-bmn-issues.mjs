import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import pkg from 'pg';
const { Pool } = pkg;

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (process.env[key]) continue;
    process.env[key] = rawValue.replace(/^['"]|['"]$/g, '');
  }
}

loadEnvFile(resolve(process.cwd(), '.env.local'));
loadEnvFile(resolve(process.cwd(), '.env'));

const dbUrl = process.env.DATABASE_URL || 'postgresql://aset_user:change-me@127.0.0.1:5432/aset_universitas';
const pool = new Pool({ connectionString: dbUrl });

async function clearBmnIssues() {
  const client = await pool.connect();
  try {
    console.log('--- 1. Memeriksa jumlah data saat ini ---');
    const countIssuesBefore = await client.query('select count(*)::int as count from asset_issues');
    const countProgBefore = await client.query('select count(*)::int as count from issue_progress');
    console.log(`Ditemukan: ${countIssuesBefore.rows[0].count} data asset_issues, ${countProgBefore.rows[0].count} data issue_progress.`);

    console.log('\n--- 2. Membuat cadangan (backup) otomatis data sebelum dihapus ---');
    const exportDir = resolve(process.cwd(), 'db/export');
    if (!existsSync(exportDir)) {
      mkdirSync(exportDir, { recursive: true });
    }

    const allIssues = await client.query('select * from asset_issues order by id asc');
    const allProgress = await client.query('select * from issue_progress order by id asc');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFilePath = resolve(exportDir, `backup_issues_before_clear_${timestamp}.json`);

    const backupData = {
      backupTimestamp: new Date().toISOString(),
      meta: {
        totalIssues: allIssues.rows.length,
        totalProgress: allProgress.rows.length,
        reason: 'Penghapusan data permasalahan BMN lokal karena adanya kekeliruan'
      },
      asset_issues: allIssues.rows,
      issue_progress: allProgress.rows
    };

    writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), 'utf8');
    console.log(`Backup berhasil disimpan ke: ${backupFilePath}`);

    console.log('\n--- 3. Menjalankan TRUNCATE dalam transaksi SQL atomic ---');
    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE issue_progress RESTART IDENTITY CASCADE;');
    await client.query('TRUNCATE TABLE asset_issues RESTART IDENTITY CASCADE;');
    await client.query('COMMIT');
    console.log('Penghapusan tabel asset_issues dan issue_progress selesai, sequence ID telah di-reset ke 1.');

    console.log('\n--- 4. Verifikasi status database pasca-eksekusi ---');
    const countIssuesAfter = await client.query('select count(*)::int as count from asset_issues');
    const countProgAfter = await client.query('select count(*)::int as count from issue_progress');
    const countAssets = await client.query('select count(*)::int as count from assets');

    console.log(`Status sekarang:`);
    console.log(`- asset_issues   : ${countIssuesAfter.rows[0].count} baris`);
    console.log(`- issue_progress : ${countProgAfter.rows[0].count} baris`);
    console.log(`- master assets  : ${countAssets.rows[0].count} baris (utuh & aman)`);

    console.log('\nPenghapusan data permasalahan lokal sukses 100%!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Terjadi kesalahan saat menghapus data, transaksi dibatalkan (ROLLBACK):', error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

clearBmnIssues();
