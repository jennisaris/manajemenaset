import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import pkg from 'pg';
const { Pool } = pkg;
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const xlsx = require('xlsx');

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
const excelPath = resolve(process.cwd(), 'data/database-permasalahan-aset.xlsx');

console.log(`Connecting to database...`);
console.log(`Reading Excel: ${excelPath}`);

if (!existsSync(excelPath)) {
  console.error(`File Excel tidak ditemukan di: ${excelPath}`);
  process.exit(1);
}

const pool = new Pool({ connectionString: dbUrl });

// Helper pemetaan kode satker kampus umum
const campusKodeSatkerMap = {
  'Universitas Riau': '139030900693425001KD',
  'Universitas Lambung Mangkurat': '139031500693381017KD',
  'Universitas Negeri Manado': '139031700693383000KD',
  'Politeknik Negeri Ujung Pandang': '139031900693481000KD',
  'Universitas Andalas': '139030300693441000KD',
  'Universitas Bengkulu': '139032600693392001KD',
  'Universitas Hasanudin': '139032300693415000KD',
  'Universitas Hasanuddin': '139032300693415000KD',
  'Universitas Udayana': '139032200693389000KD',
  'Universitas Pendidikan Ganesha': '139032200693393000KD',
  'Institut Teknologi Bandung': '139030100693412000KD',
  'Universitas Padjajaran': '139030200693413000KD',
  'Universitas Padjadjaran': '139030200693413000KD',
  'Universitas Sulawesi Barat': '139033400693423000KD',
  'Universitas Indonesia': '139030100693410000KD',
  'Universitas Gadjah Mada': '139030400693414000KD',
  'Universitas Diponegoro': '139030500693416000KD',
  'Universitas Brawijaya': '139030600693417000KD',
  'Universitas Airlangga': '139030700693418000KD',
  'Universitas Sebelas Maret': '139030800693419000KD',
  'Universitas Sumatera Utara': '139031000693420000KD',
  'Universitas Sriwijaya': '139031100693421000KD',
  'Universitas Syiah Kuala': '139031200693422000KD',
  'Universitas Jember': '139031300693423000KD',
  'Universitas Mataram': '139031400693424000KD',
  'Universitas Mulawarman': '139031600693426000KD',
  'Universitas Tadulako': '139031800693427000KD',
  'Universitas Pattimura': '139032000693428000KD',
  'Universitas Cenderawasih': '139032100693429000KD',
  'Universitas Lampung': '139032400693430000KD',
  'Universitas Jambi': '139032500693431000KD',
  'Universitas Negeri Papua': '139032700693432000KD',
  'Universitas Papua': '139032700693432000KD',
  'Universitas Malikussaleh': '139032800693433000KD',
  'Universitas Trunojoyo Madura': '139032900693434000KD',
  'Universitas Sultan Ageng Tirtayasa': '139033000693435000KD',
  'Universitas Samudra': '139033100693436000KD',
  'Universitas Siliwangi': '139033200693437000KD',
  'Universitas Tidar': '139033300693438000KD',
  'Universitas Timor': '139033500693440000KD',
};

async function getOrCreateCampusAsset(client, satkerName, jenisBarang = 'Tanah') {
  const cleanName = (satkerName || '').trim();
  if (!cleanName) return null;

  // 1. Cari aset di database yang cocok
  const res = await client.query(
    `select id, asset_code, asset_name, campus_name, nama_satker 
     from assets 
     where (campus_name ilike $1 or nama_satker ilike $1) and coalesce(is_deleted, 0) = 0
     order by id asc limit 1`,
    [`%${cleanName}%`]
  );

  if (res.rows.length > 0) {
    return res.rows[0];
  }

  // 2. Buat aset representatif jika belum ada
  const slug = cleanName
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 10)
    .toUpperCase();
  const assetCode = `BMN-PERMASALAHAN-${slug}`;

  const existingCode = await client.query('select id, asset_code, asset_name from assets where asset_code = $1 limit 1', [assetCode]);
  if (existingCode.rows.length > 0) {
    return existingCode.rows[0];
  }

  const kodeSatker = campusKodeSatkerMap[cleanName] || null;
  const assetType = jenisBarang.toLowerCase().includes('bangunan') || jenisBarang.toLowerCase().includes('gedung') ? 'building' : 'land';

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
      kodeSatker,
      `Aset BMN pada lingkungan ${cleanName} yang tercatat dalam Database Permasalahan Aset Kemdiktisaintek.`
    ]
  );

  if (assetType === 'land') {
    await client.query('insert into land_assets (asset_id, land_area_m2) values ($1, 0) on conflict do nothing', [insertRes.rows[0].id]);
  } else {
    await client.query('insert into building_assets (asset_id, building_area_m2) values ($1, 0) on conflict do nothing', [insertRes.rows[0].id]);
  }

  return insertRes.rows[0];
}

async function runImport() {
  const client = await pool.connect();
  try {
    console.log('\n--- 1. Memeriksa & Mengaplikasikan Penyesuaian Kolom Skema ---');
    await client.query(`
      alter table asset_issues add column if not exists source_row_no integer;
      alter table asset_issues add column if not exists source_satker text;
      alter table asset_issues add column if not exists source_kode_satker text;
      alter table asset_issues add column if not exists source_fingerprint text;
      alter table asset_issues add column if not exists source_data jsonb;
      alter table asset_issues add column if not exists jenis_satker text;
      alter table asset_issues add column if not exists jenis_barang text;
      alter table asset_issues add column if not exists nama_barang text;
      alter table asset_issues add column if not exists nup text;
      alter table asset_issues add column if not exists qty_luas numeric;
      alter table asset_issues add column if not exists satuan text;
      alter table asset_issues add column if not exists lokasi text;
      alter table asset_issues add column if not exists dokumen_kepemilikan text;
      alter table asset_issues add column if not exists tindak_lanjut_sebelumnya text;
      alter table asset_issues add column if not exists tindak_lanjut_kemdiktisaintek text;
      alter table asset_issues add column if not exists rencana_tindak_lanjut text;
      alter table asset_issues add column if not exists kategori_kasus text;
      alter table asset_issues add column if not exists jenis_pengelolaan text;
      alter table asset_issues add column if not exists kategori_1 text;
      alter table asset_issues add column if not exists kategori_2 text;
      alter table asset_issues add column if not exists unit_penanggung_jawab text;
      alter table asset_issues add column if not exists pic_satker text;
      alter table asset_issues add column if not exists pic_biro_bmn text;
      alter table asset_issues add column if not exists aktivitas_rapat text;
    `);
    console.log('Kolom skema siap 100%.');

    console.log('\n--- 2. Membaca Berkas Excel database-permasalahan-aset.xlsx ---');
    const wb = xlsx.readFile(excelPath);
    const sheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(sheet);
    console.log(`Berhasil membaca ${rows.length} baris data dari sheet: ${sheetName}`);

    console.log('\n--- 3. Mengosongkan data permasalahan lama sebelum import baru ---');
    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE issue_progress RESTART IDENTITY CASCADE;');
    await client.query('TRUNCATE TABLE asset_issues RESTART IDENTITY CASCADE;');

    let countIssues = 0;
    let countProgress = 0;
    const uniqueSatkerSet = new Set();

    console.log('\n--- 4. Memproses dan Mengimpor 580 Data Kasus ---');

    function str(val) {
      if (val == null) return '';
      return String(val).trim();
    }

    for (const r of rows) {
      const rowNo = r['No.'] != null ? Number(r['No.']) : null;
      const namaSatker = str(r['Nama Satker']);
      const jenisSatker = str(r['Jenis Satker']);
      const jenisBarang = str(r['Jenis Barang']);
      const namaBarang = str(r['Nama Barang']);
      const nup = r['NUP'] != null ? str(r['NUP']) : null;
      const qtyLuas = r['Qty/Luas'] != null && !isNaN(Number(r['Qty/Luas'])) ? Number(r['Qty/Luas']) : null;
      const satuan = str(r['Satuan']);
      const lokasi = str(r['Lokasi']);
      const dokumenKepemilikan = str(r['Dokumen Kepemilikan']);
      const permasalahan = str(r['Permasalahan']);
      const tinjutSebelumnya = str(r['Tindak Lanjut Sebelumnya']);
      const tinjutKemdiktisaintek = str(r['Tindak Lanjut Kemdiktisaintek']);
      const rencanaTinjut = str(r['Rencana tindak lanjut']);
      const kategoriKasus = str(r['Kategori Kasus']) || 'Administrasi';
      const jenisPengelolaan = str(r['Jenis Pengelolaan']);
      const kategori1 = str(r['Kategori 1']);
      const kategori2 = str(r['Kategori 2']);
      const unitPj = str(r['Unit penanggung jawab']);
      const picSatker = str(r['PIC new']);
      const picBiroBmn = str(r['PIC Tim Biro Keuangan dan BMN']);
      const aktivitasRapat = str(r['Aktivitas rapat']);
      const rawStatus = str(r['Status']);

      if (!namaSatker && !permasalahan) continue;
      uniqueSatkerSet.add(namaSatker);

      // Cari atau buat aset terkait
      const asset = await getOrCreateCampusAsset(client, namaSatker, jenisBarang);
      const assetId = asset ? asset.id : 1;

      // Normalisasi status
      let dbStatus = 'sedang_ditindaklanjuti';
      const statusLower = rawStatus.toLowerCase();
      if (statusLower.includes('selesai')) {
        dbStatus = 'selesai';
      } else if (statusLower.includes('proses')) {
        dbStatus = 'sedang_ditindaklanjuti';
      } else if (statusLower.includes('belum')) {
        dbStatus = 'permasalahan';
      }

      // Normalisasi prioritas
      let priority = 'sedang';
      if (kategoriKasus.toLowerCase().includes('perkara')) {
        priority = 'mendesak';
      } else if (kategoriKasus.toLowerCase().includes('sengketa')) {
        priority = 'tinggi';
      }

      // Normalisasi issue_type (tipe hukum)
      let issueType = 'administrasi';
      if (kategoriKasus.toLowerCase().includes('perkara')) {
        issueType = 'perkara_hukum';
      } else if (kategoriKasus.toLowerCase().includes('non litigasi')) {
        issueType = 'sengketa_non_litigasi';
      } else if (kategoriKasus.toLowerCase().includes('sengketa')) {
        issueType = 'sengketa_tanah';
      }

      // Judul isu yang rapi dan informatif
      let issueTitle = permasalahan.replace(/\r?\n/g, ' ').slice(0, 120);
      if (namaBarang && !issueTitle.toLowerCase().includes(namaBarang.toLowerCase())) {
        issueTitle = `[${namaSatker}] ${namaBarang}: ${issueTitle}`;
      } else {
        issueTitle = `[${namaSatker}] ${issueTitle}`;
      }

      const insertIssueQuery = `
        insert into asset_issues (
          asset_id, issue_title, issue_type, priority, status, description,
          source_row_no, source_satker, jenis_satker, jenis_barang, nama_barang,
          nup, qty_luas, satuan, lokasi, dokumen_kepemilikan,
          tindak_lanjut_sebelumnya, tindak_lanjut_kemdiktisaintek, rencana_tindak_lanjut,
          kategori_kasus, jenis_pengelolaan, kategori_1, kategori_2,
          unit_penanggung_jawab, pic_satker, pic_biro_bmn, aktivitas_rapat,
          source_data, created_at, updated_at
        ) values (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11,
          $12, $13, $14, $15, $16,
          $17, $18, $19,
          $20, $21, $22, $23,
          $24, $25, $26, $27,
          $28, now(), now()
        ) returning id
      `;

      const issueRes = await client.query(insertIssueQuery, [
        assetId,
        issueTitle,
        issueType,
        priority,
        dbStatus,
        permasalahan,
        rowNo,
        namaSatker,
        jenisSatker,
        jenisBarang,
        namaBarang,
        nup,
        qtyLuas,
        satuan,
        lokasi,
        dokumenKepemilikan,
        tinjutSebelumnya,
        tinjutKemdiktisaintek,
        rencanaTinjut,
        kategoriKasus,
        jenisPengelolaan,
        kategori1,
        kategori2,
        unitPj,
        picSatker,
        picBiroBmn,
        aktivitasRapat,
        JSON.stringify(r),
      ]);

      const issueId = issueRes.rows[0].id;
      countIssues++;

      // Simpan riwayat tindak lanjut ke issue_progress jika ada
      if (tinjutKemdiktisaintek || rencanaTinjut || aktivitasRapat) {
        const progDesc = [
          tinjutKemdiktisaintek ? `Tindak Lanjut Kemdiktisaintek:\n${tinjutKemdiktisaintek}` : '',
          rencanaTinjut ? `Rencana Tindak Lanjut:\n${rencanaTinjut}` : '',
          aktivitasRapat ? `Aktivitas Rapat & Koordinasi:\n${aktivitasRapat}` : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        const pj = [picBiroBmn, picSatker, unitPj].filter(Boolean).join(' / ') || 'Tim BMN';

        await client.query(
          `insert into issue_progress (
            issue_id, progress_date, progress_description, responsible_person, result_note, status
          ) values ($1, current_date, $2, $3, $4, $5)`,
          [
            issueId,
            progDesc || 'Pencatatan penanganan permasalahan BMN',
            pj,
            `Jenis Pengelolaan: ${jenisPengelolaan || '-'}, Kategori: ${kategoriKasus || '-'}`,
            dbStatus
          ]
        );
        countProgress++;
      }
    }

    await client.query('COMMIT');

    console.log('\n=== HASIL IMPORT DATABASE PERMASALAHAN BMN ===');
    console.log(`✓ Total Data asset_issues Berhasil Diimpor : ${countIssues} kasus`);
    console.log(`✓ Total Riwayat issue_progress Dibuat    : ${countProgress} log`);
    console.log(`✓ Total Satker / Instansi Unik Terdata   : ${uniqueSatkerSet.size} satker`);

    // Verifikasi count langsung dari tabel database
    const verifyIssues = await client.query('select count(*)::int as count from asset_issues');
    const verifyProg = await client.query('select count(*)::int as count from issue_progress');
    const verifySatker = await client.query('select count(distinct source_satker)::int as count from asset_issues');

    console.log(`\n=== VERIFIKASI POSTGRESQL ===`);
    console.log(`- SELECT COUNT(*) FROM asset_issues         : ${verifyIssues.rows[0].count} baris`);
    console.log(`- SELECT COUNT(*) FROM issue_progress       : ${verifyProg.rows[0].count} baris`);
    console.log(`- SELECT COUNT(DISTINCT source_satker)      : ${verifySatker.rows[0].count} satker`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Terjadi kesalahan saat import data:', error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runImport();
