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
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS tgl_perolehan_date date;
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS tgl_buku_pertama_date date;
        ALTER TABLE assets ADD COLUMN IF NOT EXISTS tgl_psp_date date;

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

        -- Vertical splitting: asset_raw_payloads
        CREATE TABLE IF NOT EXISTS asset_raw_payloads (
          asset_id bigint primary key references assets(id) on delete cascade,
          raw_payload jsonb not null,
          created_at timestamptz default now(),
          updated_at timestamptz default now()
        );

        -- Consolidated BMN Items table
        CREATE TABLE IF NOT EXISTS bmn_items (
          id bigserial primary key,
          category varchar(32) not null,
          jenis_bmn text,
          kode_satker text,
          nama_satker text,
          kode_barang text,
          nup text,
          nama_barang text,
          status_bmn text,
          merk text,
          tipe text,
          kondisi text,
          umur_aset integer,
          intra_extra text,
          henti_guna text,
          status_sbsn text,
          latitude numeric,
          longitude numeric,
          alamat_lokasi text,
          created_at timestamptz default now(),
          updated_at timestamptz default now(),
          is_deleted integer not null default 0
        );
      END $$;

      -- High Performance Indexes
      CREATE INDEX IF NOT EXISTS idx_assets_satker_active ON assets(kode_satker, is_deleted) WHERE is_deleted = 0;
      CREATE INDEX IF NOT EXISTS idx_assets_campus_active ON assets(campus_name, is_deleted) WHERE is_deleted = 0;
      CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(asset_type);
      CREATE INDEX IF NOT EXISTS idx_assets_is_deleted_verification ON assets(is_deleted, verification_status);
      CREATE INDEX IF NOT EXISTS idx_assets_tgl_perolehan_date ON assets(tgl_perolehan_date);
      CREATE INDEX IF NOT EXISTS idx_asset_issues_asset_id ON asset_issues(asset_id);
      CREATE INDEX IF NOT EXISTS idx_issue_progress_issue_id ON issue_progress(issue_id);
      CREATE INDEX IF NOT EXISTS idx_asset_utilizations_asset_id ON asset_utilizations(asset_id);
      CREATE INDEX IF NOT EXISTS idx_profiles_role_id ON profiles(role_id);
      CREATE INDEX IF NOT EXISTS idx_profiles_kode_satker ON profiles(kode_satker);
      CREATE INDEX IF NOT EXISTS idx_bmn_disposals_satker ON bmn_disposals(kode_satker);
      CREATE INDEX IF NOT EXISTS idx_bmn_disposals_status ON bmn_disposals(status);
      CREATE INDEX IF NOT EXISTS idx_bmn_items_cat_satker ON bmn_items(category, kode_satker);
      CREATE INDEX IF NOT EXISTS idx_bmn_items_active ON bmn_items(is_deleted) WHERE is_deleted = 0;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_assets_asset_code_active ON assets(asset_code) WHERE is_deleted = 0;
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
