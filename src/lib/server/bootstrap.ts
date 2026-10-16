import 'server-only';
import { directQuery } from '@/lib/server/db';

let migrated = false;

/**
 * Run all schema migrations once at server startup.
 * Safe to call multiple times (idempotent via IF NOT EXISTS).
 */
export async function runMigrations(): Promise<void> {
  if (migrated) return;

  try {
    const migrationSql = `
      DO $$
      BEGIN
        -- Asset columns
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS status_sertifikasi text;
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS nilai_perolehan_pertama numeric;
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS luas_bangunan numeric;
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS no_psp text;
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS alamat text;
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS kode_satker text;
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS nama_satker text;

        -- Profile columns
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS nip text;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS satuan_kerja text;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS kode_satker text;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone_number text;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS assignment_letter_name text;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS assignment_letter_path text;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS assignment_letter_url text;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS rejection_reason text;
        ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_status_check;
        ALTER TABLE profiles ADD CONSTRAINT profiles_status_check CHECK (status in ('aktif', 'nonaktif', 'menunggu_persetujuan', 'ditolak'));

        -- Rate limits table
        CREATE TABLE IF NOT EXISTS rate_limits (
          key text primary key,
          count integer not null default 1,
          reset_time bigint not null
        );
        CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_time on rate_limits (reset_time);

        -- BMN soft delete columns
        ALTER TABLE bmn_alat_angkutan ADD COLUMN IF NOT EXISTS is_deleted integer not null default 0;
        ALTER TABLE bmn_khusus_tik ADD COLUMN IF NOT EXISTS is_deleted integer not null default 0;
        ALTER TABLE bmn_non_tik ADD COLUMN IF NOT EXISTS is_deleted integer not null default 0;
      END $$;
    `.trim();

    await directQuery(migrationSql);
    migrated = true;
  } catch (err) {
    console.error('[bootstrap] Batched migration error (falling back to direct):', err);
    try {
      await directQuery('alter table assets add column if not exists status_sertifikasi text').catch(() => null);
      await directQuery('alter table assets add column if not exists nilai_perolehan_pertama numeric').catch(() => null);
      await directQuery('alter table assets add column if not exists luas_bangunan numeric').catch(() => null);
      await directQuery('alter table assets add column if not exists no_psp text').catch(() => null);
      await directQuery('alter table assets add column if not exists alamat text').catch(() => null);
      await directQuery('alter table assets add column if not exists kode_satker text').catch(() => null);
      await directQuery('alter table assets add column if not exists nama_satker text').catch(() => null);
      migrated = true;
    } catch {
      // safe fallback
    }
  }
}

/**
 * Check if migrations have completed.
 */
export function isMigrated(): boolean {
  return migrated;
}

