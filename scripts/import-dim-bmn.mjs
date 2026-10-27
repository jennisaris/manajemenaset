import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import pkg from 'pg';
import { createRequire } from 'node:module';

const { Pool } = pkg;
const require = createRequire(import.meta.url);
const xlsx = require('xlsx');

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

loadEnvFile(resolve(process.cwd(), '.env.local'));
loadEnvFile(resolve(process.cwd(), '.env'));

const excelPath = process.env.DIM_BMN_XLSX || 'C:/Users/ariefkamardy/Downloads/DIM BMN.xlsx';
const dbUrl = process.env.DATABASE_URL || 'postgresql://aset_user:change-me@127.0.0.1:5432/aset_universitas';
const pool = new Pool({ connectionString: dbUrl });

const clean = (value) => {
  if (value === null || value === undefined) return null;
  const result = String(value).replace(/\u0000/g, '').trim();
  return result || null;
};

const slug = (value) => (clean(value) || 'satker')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 48) || 'satker';

const satkerCode = (value) => {
  const match = clean(value)?.match(/6\d{5}/);
  return match ? match[0] : clean(value);
};

function classifyIssueType(row) {
  const text = Object.values(row).filter(Boolean).join(' ').toLowerCase();
  if (/sengketa|perkara|pengadilan|kasasi|gugatan|eksekusi/.test(text)) return 'sengketa_tanah';
  if (/ahli waris|klaim|pihak ketiga/.test(text)) return 'klaim_pihak_ketiga';
  if (/sertipikat|sertifikat|dokumen|pencatatan|simak|sakti/.test(text)) return 'dokumen_bermasalah';
  if (/dikuasai|penyerobot|penguasaan|rumah warga|pagar/.test(text)) return 'aset_dikuasai_pihak_lain';
  if (/pemanfaatan|sewa|pinjam pakai|penggunaan/.test(text)) return 'pemanfaatan_tidak_sesuai';
  return 'lainnya';
}

function classifyStatus(row) {
  const followUp = `${clean(row['Tindak Lanjut Sebelumnya']) || ''} ${clean(row['Tindak Lanjut Kemdiktisaintek']) || ''}`.trim();
  if (/\bselesai\b/i.test(row['Tindak Lanjut Kemdiktisaintek'] || '')) return 'selesai';
  if (followUp || clean(row['Rencana tindak lanjut'])) return 'sedang_ditindaklanjuti';
  return 'permasalahan';
}

function titleFor(row) {
  const number = clean(row['No.']);
  const problem = clean(row['Permasalahan']);
  const fallback = [row['Kategori Kasus'], row['Jenis Pengelolaan'], row['Jenis Barang']]
    .map(clean).filter(Boolean).join(' - ') || 'Data Permasalahan BMN';
  const firstLine = (problem || fallback).split(/\r?\n/)[0].replace(/\s+/g, ' ').trim();
  const prefix = number ? `DIM BMN #${number} - ` : 'DIM BMN - ';
  return `${prefix}${firstLine}`.slice(0, 240);
}

function fingerprint(row) {
  return createHash('sha256').update(JSON.stringify(row)).digest('hex');
}

function assetType(row) {
  const kind = `${clean(row['Jenis Barang']) || ''} ${clean(row['Nama Barang']) || ''}`.toLowerCase();
  return /tanah|bangunan|gedung|lahan|konstruksi/.test(kind) ? 'land' : 'building';
}

async function findOrCreateRepresentativeAsset(client, row, assetCache) {
  const name = clean(row['Satker/Instansi']) || 'Satker Tidak Diketahui';
  const code = satkerCode(row['Kode Satker']);
  const key = `${code || ''}|${name.toLowerCase()}`;
  if (assetCache.has(key)) return assetCache.get(key);

  const found = await client.query(
    `select id, asset_code, asset_name, campus_name, nama_satker, kode_satker
     from assets
     where ($1::text is not null and (kode_satker = $1::text or kode_satker like '%' || $1::text || '%'))
        or lower(coalesce(campus_name, '')) = lower($2)
        or lower(coalesce(nama_satker, '')) = lower($2)
     order by id asc limit 1`,
    [code, name]
  );
  if (found.rows.length) {
    assetCache.set(key, found.rows[0]);
    return found.rows[0];
  }

  const assetCode = `DIM-BMN-${code || slug(name)}`.slice(0, 80);
  const inserted = await client.query(
    `insert into assets (
       asset_code, asset_name, asset_type, campus_name, nama_satker, kode_satker,
       verification_status, ownership_status, condition_status, address
     ) values ($1,$2,$3,$4,$4,$5,'terverifikasi','Milik Pemerintah RI','Perlu Ditindaklanjuti',$6)
     on conflict (asset_code) do update set campus_name=excluded.campus_name, nama_satker=excluded.nama_satker, kode_satker=excluded.kode_satker
     returning id, asset_code, asset_name, campus_name, nama_satker, kode_satker`,
    [assetCode, `Data DIM BMN - ${name}`, assetType(row), name, code, clean(row['Lokasi'])]
  );
  assetCache.set(key, inserted.rows[0]);
  return inserted.rows[0];
}

async function main() {
  if (!existsSync(excelPath)) throw new Error(`File Excel tidak ditemukan: ${excelPath}`);
  const workbook = xlsx.readFile(excelPath, { cellDates: true });
  const sheet = workbook.Sheets.Database || workbook.Sheets[workbook.SheetNames[0]];
  const matrix = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: false });
  const headers = matrix[2].map((header) => clean(header));
  const rows = matrix.slice(3).map((values, index) => {
    const row = {};
    headers.forEach((header, columnIndex) => { if (header) row[header] = clean(values[columnIndex]); });
    row.__worksheet_row = index + 4;
    return row;
  });

  const client = await pool.connect();
  const assetCache = new Map();
  let inserted = 0;
  let updated = 0;
  let progressInserted = 0;

  try {
    await client.query('begin');
    await client.query('alter table asset_issues add column if not exists source_row_no integer');
    await client.query('alter table asset_issues add column if not exists source_satker text');
    await client.query('alter table asset_issues add column if not exists source_kode_satker text');
    await client.query('alter table asset_issues add column if not exists source_fingerprint text');
    await client.query('alter table asset_issues add column if not exists source_data jsonb');
    await client.query('create unique index if not exists idx_asset_issues_source_fingerprint on asset_issues(source_fingerprint) where source_fingerprint is not null');

    for (const row of rows) {
      const sourceData = { ...row };
      delete sourceData.__worksheet_row;
      const sourceSatker = clean(row['Satker/Instansi']);
      const sourceCode = satkerCode(row['Kode Satker']);
      const sourceFingerprint = fingerprint(sourceData);
      const asset = await findOrCreateRepresentativeAsset(client, row, assetCache);
      const status = classifyStatus(row);
      const description = clean(row['Permasalahan']) || `Kasus ${clean(row['Kategori Kasus']) || 'BMN'} pada ${sourceSatker || 'Satker'} belum memiliki uraian permasalahan terpisah di sumber Excel.`;
      const issueValues = [asset.id, titleFor(row), classifyIssueType(row), status === 'selesai' ? 'sedang' : status === 'sedang_ditindaklanjuti' ? 'tinggi' : 'sedang', status, description, clean(row['No.']), sourceSatker, sourceCode, sourceFingerprint, JSON.stringify(sourceData)];
      const result = await client.query(
        `insert into asset_issues (asset_id, issue_title, issue_type, priority, status, description, source_row_no, source_satker, source_kode_satker, source_fingerprint, source_data)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)
         on conflict (source_fingerprint) where source_fingerprint is not null do update set
           asset_id=excluded.asset_id, issue_title=excluded.issue_title, issue_type=excluded.issue_type,
           priority=excluded.priority, status=excluded.status, description=excluded.description,
           source_row_no=excluded.source_row_no, source_satker=excluded.source_satker,
           source_kode_satker=excluded.source_kode_satker, source_data=excluded.source_data, updated_at=now()
         returning id, (xmax = 0) as inserted`,
        issueValues
      );
      const issueId = result.rows[0].id;
      if (result.rows[0].inserted) inserted++; else updated++;

      const progressText = [row['Tindak Lanjut Sebelumnya'], row['Tindak Lanjut Kemdiktisaintek'], row['Rencana tindak lanjut']]
        .map(clean).filter(Boolean).join('\n\n');
      if (progressText) {
        const progressStatus = status === 'selesai' ? 'selesai' : 'dalam_proses';
        const existing = await client.query("select id from issue_progress where issue_id = $1 and progress_description like '[DIM BMN IMPORT]%' limit 1", [issueId]);
        const progressDescription = `[DIM BMN IMPORT]\n${progressText}`;
        if (existing.rows.length) {
          await client.query('update issue_progress set progress_description=$1, status=$2, updated_at=now() where id=$3', [progressDescription, progressStatus, existing.rows[0].id]);
        } else {
          await client.query('insert into issue_progress (issue_id, progress_date, progress_description, responsible_person, result_note, status) values ($1,current_date,$2,$3,$4,$5)', [issueId, progressDescription, clean(row['PIC new']) || clean(row['PIC Tim Biro Keuangan dan BMN']), clean(row['Aktivitas Rapat']), progressStatus]);
          progressInserted++;
        }
      }
    }
    await client.query('commit');
    console.log(JSON.stringify({ sourceRows: rows.length, inserted, updated, progressInserted, representatives: assetCache.size }, null, 2));
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => { console.error(error instanceof Error ? error.stack : error); process.exitCode = 1; });
