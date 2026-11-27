import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import pkg from 'pg';
const { Pool } = pkg;
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const xlsx = require('xlsx');

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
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

const dbUrl =
  process.env.DATABASE_URL ||
  'postgresql://aset_user:change-me@127.0.0.1:5432/aset_universitas';
const excelPath =
  process.argv[2] ||
  'C:/Users/ariefkamardy/.gemini/antigravity/brain/944594be-f2d3-46b6-843f-d8ac6798da60/.user_uploaded/media_1794724409625_cad79755.xlsx';

const pool = new Pool({ connectionString: dbUrl });

function str(val) {
  if (val == null) return '';
  return String(val).trim();
}

function isChecked(val) {
  const s = str(val);
  return s.length > 0;
}

const CANONICAL_JENIS_PENGELOLAAN = {
  'penetapan status penggunaan': 'Penetapan Status Penggunaan',
  'pengamanan administrasi': 'Pengamanan Administrasi',
  'alih status penggunaan': 'Alih Status Penggunaan',
  'pengamanan hukum': 'Pengamanan Hukum',
  'pengamanan fisik': 'Pengamanan Fisik',
  'koreksi pencatatan': 'Koreksi Pencatatan',
  'pengawasan dan pengendalian': 'Pengawasan dan Pengendalian',
  'pemindahtanganan penjualan': 'Pemindahtanganan Penjualan',
  'pinjam pakai': 'Pinjam Pakai',
  'hibah': 'Hibah',
  'penggunaan sementara': 'Penggunaan Sementara',
  'konstruksi dalam pengerjaan': 'Konstruksi Dalam Pengerjaan',
  'sewa': 'Sewa',
  'tukar menukar': 'Tukar Menukar',
};

function normalizeJenisPengelolaan(raw) {
  const s = str(raw);
  if (!s) return '';
  const lower = s.toLowerCase();
  if (CANONICAL_JENIS_PENGELOLAAN[lower]) return CANONICAL_JENIS_PENGELOLAAN[lower];
  return s;
}

function normalizeSatkerName(raw) {
  const s = str(raw).replace(/"/g, '').replace(/\s+/g, ' ');
  if (!s) return '';
  return s.replace(
    /\b(Wilayah)\s+([ivx]+)\b/gi,
    (_, prefix, roman) => `${prefix} ${roman.toUpperCase()}`
  );
}

/**
 * Pemetaan Kategori Kasus berdasarkan 15 Jenis Pengelolaan (tanpa irisan):
 * - Pengamanan Hukum -> Perkara Hukum
 * - Pengamanan Fisik -> Sengketa
 * - 13 jenis lainnya (termasuk Pengawasan dan Pengendalian) -> Administrasi
 */
function resolveKategoriKasus(jenisPengelolaan, fallbackKategori) {
  const jp = str(jenisPengelolaan).toLowerCase();
  if (jp === 'pengamanan hukum') return 'Perkara Hukum';
  if (jp === 'pengamanan fisik') return 'Sengketa';
  if (jp) return 'Administrasi';

  const fb = str(fallbackKategori);
  if (fb === 'Perkara Hukum' || fb === 'Sengketa' || fb === 'Administrasi') return fb;
  return 'Administrasi';
}

/**
 * Pemetaan status ke 6 tahapan standar pada src/lib/issue-stages.ts
 * Kolom Excel indeks 25..30:
 * 25: SIMAN (5%), 26: Kronologi (10%), 27: Tahap 1 KPB (20%),
 * 28: Tahap 2 Internal (25%), 29: Tahap 3 Pengelola (35%), 30: Selesai (5%)
 */
function resolveStageStatus(row, statusExcel) {
  if (str(statusExcel).toLowerCase() === 'selesai' || isChecked(row[30])) {
    return 'selesai';
  }
  if (isChecked(row[29])) return 'tahap_3_pengelola';
  if (isChecked(row[28])) return 'tahap_2_internal';
  if (isChecked(row[27])) return 'tahap_1_kpb_biro';
  if (isChecked(row[26])) return 'tahap_kronologi';
  return 'tahap_siman';
}

function normalizePeriode(periodeRaw, dbStatus) {
  const up = str(periodeRaw).toUpperCase();
  if (up === '2025') return '2025';
  if (up === 'SMT I' || up === 'SMT 1') return 'SMT I';
  if (up === 'SMT II' || up === 'SMT 2') return 'SMT II';
  if (up) return str(periodeRaw);
  return dbStatus === 'selesai' ? 'Selesai' : 'Proses';
}

async function getOrCreateCampusAsset(client, satkerName, kodeSatker, jenisBarang = 'Tanah') {
  const cleanName = str(satkerName);
  if (!cleanName) return null;

  if (kodeSatker) {
    const codeStr = str(kodeSatker);
    const resKode = await client.query(
      `select id, asset_code, asset_name, campus_name, nama_satker
       from assets
       where kode_satker ilike $1 and coalesce(is_deleted, 0) = 0
       order by id asc limit 1`,
      [`%${codeStr}%`]
    );
    if (resKode.rows.length > 0) return resKode.rows[0];
  }

  const resName = await client.query(
    `select id, asset_code, asset_name, campus_name, nama_satker
     from assets
     where (campus_name ilike $1 or nama_satker ilike $1) and coalesce(is_deleted, 0) = 0
     order by id asc limit 1`,
    [`%${cleanName}%`]
  );
  if (resName.rows.length > 0) return resName.rows[0];

  const slug = cleanName.replace(/[^A-Za-z0-9]/g, '').slice(0, 10).toUpperCase() || 'SATKER';
  const assetCode = `BMN-PERMASALAHAN-${slug}`;

  const existingCode = await client.query(
    'select id, asset_code, asset_name from assets where asset_code = $1 limit 1',
    [assetCode]
  );
  if (existingCode.rows.length > 0) return existingCode.rows[0];

  const jbLower = str(jenisBarang).toLowerCase();
  const assetType =
    jbLower.includes('bangunan') || jbLower.includes('gedung') ? 'building' : 'land';

  const insertRes = await client.query(
    `insert into assets (
      asset_code, asset_name, asset_type, campus_name, nama_satker, kode_satker,
      verification_status, ownership_status, condition_status, description
    ) values ($1, $2, $3, $4, $4, $5, 'terverifikasi', 'Milik Pemerintah RI / Kemdiktisaintek', 'Dalam Sengketa / Permasalahan BMN', $6)
    returning id, asset_code, asset_name`,
    [
      assetCode,
      `Aset Portofolio BMN ${cleanName}`,
      assetType,
      cleanName,
      kodeSatker ? str(kodeSatker) : null,
      `Aset BMN pada lingkungan ${cleanName} yang tercatat dalam Database Permasalahan Aset Kemdiktisaintek.`
    ]
  );

  if (assetType === 'land') {
    await client.query(
      'insert into land_assets (asset_id, land_area_m2) values ($1, 0) on conflict do nothing',
      [insertRes.rows[0].id]
    );
  } else {
    await client.query(
      'insert into building_assets (asset_id, building_area_m2) values ($1, 0) on conflict do nothing',
      [insertRes.rows[0].id]
    );
  }

  return insertRes.rows[0];
}

async function runImport() {
  const client = await pool.connect();
  try {
    console.log(`Membaca file Excel: ${excelPath}`);
    const wb = xlsx.readFile(excelPath);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rawRows = xlsx.utils.sheet_to_json(ws, { header: 1, defval: '' });
    const dataRows = rawRows.slice(3).filter((r) => r.some((cell) => str(cell) !== ''));

    console.log(`Total baris data terbaca: ${dataRows.length}`);

    await client.query('BEGIN');
    await client.query('alter table asset_issues add column if not exists periode text;');
    await client.query('TRUNCATE TABLE issue_progress RESTART IDENTITY CASCADE;');
    await client.query('TRUNCATE TABLE asset_issues RESTART IDENTITY CASCADE;');

    const insertIssueQuery = `
      insert into asset_issues (
        asset_id, issue_title, issue_type, priority, status, description,
        source_row_no, source_satker, source_kode_satker, jenis_satker, jenis_barang, nama_barang,
        nup, qty_luas, satuan, lokasi, dokumen_kepemilikan,
        tindak_lanjut_sebelumnya, tindak_lanjut_kemdiktisaintek, rencana_tindak_lanjut,
        kategori_kasus, jenis_pengelolaan, kategori_1, kategori_2,
        unit_penanggung_jawab, pic_satker, pic_biro_bmn, aktivitas_rapat,
        periode, source_data, created_at, updated_at
      ) values (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12,
        $13, $14, $15, $16, $17,
        $18, $19, $20,
        $21, $22, $23, $24,
        $25, $26, $27, $28,
        $29, $30, now(), now()
      ) returning id
    `;

    let countIssues = 0;
    let countProgress = 0;
    const kategoriCounts = { Administrasi: 0, Sengketa: 0, 'Perkara Hukum': 0 };
    const stageCounts = {};

    for (const r of dataRows) {
      const rowNoRaw = str(r[0]);
      const rowNo = rowNoRaw && !isNaN(Number(rowNoRaw)) ? Number(rowNoRaw) : null;
      const namaSatker = normalizeSatkerName(r[1]);
      const jenisSatker = str(r[2]);
      const kodeSatker = str(r[3]) || null;
      const jenisBarang = str(r[4]);
      const namaBarang = str(r[5]);
      const nup = str(r[6]) || null;
      const qtyRaw = str(r[7]);
      const qtyLuas = qtyRaw && !isNaN(Number(qtyRaw)) ? Number(qtyRaw) : null;
      const satuan = str(r[8]);
      const lokasi = str(r[9]);
      const dokumenKepemilikan = str(r[10]);
      let permasalahan = str(r[11]);
      const tlSebelumnya = str(r[12]);
      const tlKemdikti = str(r[13]);
      const rencanaTl = str(r[14]);
      const timeline = str(r[15]);
      const kategoriKasusExcel = str(r[16]);
      const jenisPengelolaan = normalizeJenisPengelolaan(r[17]);
      const kategori1 = str(r[18]);
      const kategori2 = str(r[19]);
      const unitPj = str(r[20]);
      const picSatker = str(r[21]);
      const periodeRaw = str(r[22]);
      const picBiroBmn = str(r[23]);
      const aktivitasRapat = str(r[24]);
      const progresRaw = r[31];
      const statusExcel = str(r[32]);
      const indikatorPenyelesaian = str(r[33]);

      const kategoriKasus = resolveKategoriKasus(jenisPengelolaan, kategoriKasusExcel);
      const dbStatus = resolveStageStatus(r, statusExcel);
      const periodeNorm = normalizePeriode(periodeRaw, dbStatus);

      kategoriCounts[kategoriKasus] = (kategoriCounts[kategoriKasus] || 0) + 1;
      stageCounts[dbStatus] = (stageCounts[dbStatus] || 0) + 1;

      if (!permasalahan) {
        permasalahan = qtyLuas
          ? `Administrasi Pengelolaan BMN / Kuantitas Aset (${qtyLuas} ${satuan || 'item'}) pada ${namaSatker}`
          : `Administrasi Pengelolaan BMN pada ${namaSatker}`;
      }

      let priority = 'sedang';
      let issueType = 'administrasi';
      if (kategoriKasus === 'Perkara Hukum') {
        priority = 'mendesak';
        issueType = 'perkara_hukum';
      } else if (kategoriKasus === 'Sengketa') {
        priority = 'tinggi';
        issueType = 'sengketa_tanah';
      }

      const cleanTitle = permasalahan.replace(/\r?\n/g, ' ').slice(0, 120);
      const issueTitle =
        namaBarang && !cleanTitle.toLowerCase().includes(namaBarang.toLowerCase())
          ? `[${namaSatker}] ${namaBarang}: ${cleanTitle}`
          : `[${namaSatker}] ${cleanTitle}`;

      const asset = await getOrCreateCampusAsset(client, namaSatker, kodeSatker, jenisBarang);
      const assetId = asset ? asset.id : 1;

      const sourceData = {
        no: rowNo,
        satker_instansi: namaSatker,
        jenis_satker: jenisSatker,
        kode_satker: kodeSatker,
        jenis_barang: jenisBarang,
        nama_barang: namaBarang,
        nup,
        qty_luas: qtyLuas,
        satuan,
        lokasi,
        dokumen_kepemilikan: dokumenKepemilikan,
        permasalahan,
        tindak_lanjut_sebelumnya: tlSebelumnya,
        tindak_lanjut_kemdiktisaintek: tlKemdikti,
        rencana_tindak_lanjut: rencanaTl,
        timeline,
        kategori_kasus_excel: kategoriKasusExcel,
        kategori_kasus_applied: kategoriKasus,
        jenis_pengelolaan: jenisPengelolaan,
        kategori_1: kategori1,
        kategori_2: kategori2,
        unit_penanggung_jawab: unitPj,
        pic_satker: picSatker,
        periode: periodeRaw,
        pic_biro_bmn: picBiroBmn,
        aktivitas_rapat: aktivitasRapat,
        bobot_tahap: {
          siman_5: isChecked(r[25]),
          kronologi_10: isChecked(r[26]),
          tahap_1_kpb_20: isChecked(r[27]),
          tahap_2_internal_25: isChecked(r[28]),
          tahap_3_pengelola_35: isChecked(r[29]),
          selesai_5: isChecked(r[30])
        },
        progres_penyelesaian: progresRaw === '' ? null : Number(progresRaw),
        status_excel: statusExcel,
        indikator_penyelesaian: indikatorPenyelesaian
      };

      const res = await client.query(insertIssueQuery, [
        assetId,
        issueTitle,
        issueType,
        priority,
        dbStatus,
        permasalahan,
        rowNo,
        namaSatker,
        kodeSatker,
        jenisSatker,
        jenisBarang,
        namaBarang,
        nup,
        qtyLuas,
        satuan,
        lokasi,
        dokumenKepemilikan,
        tlSebelumnya,
        tlKemdikti,
        rencanaTl,
        kategoriKasus,
        jenisPengelolaan,
        kategori1,
        kategori2,
        unitPj,
        picSatker,
        picBiroBmn,
        aktivitasRapat,
        periodeNorm,
        JSON.stringify(sourceData)
      ]);

      const issueId = res.rows[0].id;
      countIssues++;

      const progDesc = [tlKemdikti, tlSebelumnya, rencanaTl].filter(Boolean).join(' | ');
      const pj = [picBiroBmn, picSatker, unitPj].filter(Boolean).join(' / ') || 'Tim Biro Keuangan dan BMN';

      await client.query(
        `insert into issue_progress (
          issue_id, progress_date, progress_description, responsible_person, result_note, status
        ) values ($1, current_date, $2, $3, $4, $5)`,
        [
          issueId,
          progDesc || 'Pencatatan penanganan permasalahan BMN',
          pj,
          `Jenis Pengelolaan: ${jenisPengelolaan || '-'}, Kategori: ${kategoriKasus}, Status Excel: ${statusExcel || '-'}`,
          dbStatus
        ]
      );
      countProgress++;
    }

    await client.query('COMMIT');
    console.log('=== IMPORT SELESAI ===');
    console.log('Total asset_issues inserted:', countIssues);
    console.log('Total issue_progress inserted:', countProgress);
    console.log('Distribusi Kategori Kasus:', kategoriCounts);
    console.log('Distribusi Tahapan Status:', stageCounts);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('IMPORT GAGAL (ROLLBACK):', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runImport();

