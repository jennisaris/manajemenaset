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
const excelPath = resolve('C:\\xampp\\htdocs\\manajemenaset\\data\\DIM-UPDATE-1.xlsx');
const pool = new Pool({ connectionString: dbUrl });

function str(val) {
  if (val == null) return '';
  return String(val).trim();
}

async function getOrCreateCampusAsset(client, satkerName, kodeSatker, jenisBarang = 'Tanah') {
  const cleanName = (satkerName || '').trim();
  if (!cleanName) return null;

  if (kodeSatker) {
    const codeStr = String(kodeSatker).trim();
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

  const slug = cleanName.replace(/[^A-Za-z0-9]/g, '').slice(0, 10).toUpperCase();
  const assetCode = `BMN-PERMASALAHAN-${slug}`;

  const existingCode = await client.query(
    'select id, asset_code, asset_name from assets where asset_code = $1 limit 1',
    [assetCode]
  );
  if (existingCode.rows.length > 0) return existingCode.rows[0];

  const assetType = (jenisBarang || '').toLowerCase().includes('bangunan') || (jenisBarang || '').toLowerCase().includes('gedung')
    ? 'building'
    : 'land';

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
      kodeSatker ? String(kodeSatker).trim() : null,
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

async function runSync() {
  const client = await pool.connect();
  try {
    console.log('=== MEMULAI SINKRONISASI LENGKAP 875 DATA DARI DIM-UPDATE-1.xlsx ===');
    console.log(`Membaca dokumen: ${excelPath}`);

    // 1. Pastikan kolom periode ada di tabel asset_issues
    await client.query(`
      alter table asset_issues add column if not exists periode text;
    `);

    // 2. Baca seluruh baris Excel
    const wb = xlsx.readFile(excelPath);
    const rows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    console.log(`Berhasil membaca ${rows.length} baris data dari Excel.`);

    // 3. Mulai transaksi database
    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE issue_progress RESTART IDENTITY CASCADE;');
    await client.query('TRUNCATE TABLE asset_issues RESTART IDENTITY CASCADE;');

    let countIssues = 0;
    let countProgress = 0;
    const satkerSet = new Set();
    const kategoriCounts = { Administrasi: 0, Sengketa: 0, 'Perkara Hukum': 0 };
    const periodeCounts = { '2025': 0, 'SMT I': 0, 'SMT II': 0, 'Proses': 0 };
    const statusCounts = { Selesai: 0, Proses: 0 };

    for (const r of rows) {
      const rowNo = r['No.'] != null ? Number(r['No.']) : null;
      const namaSatker = str(r['Satker/Instansi'] || r['Nama Satker']);
      const jenisSatker = str(r['Jenis Satker']);
      const kodeSatker = r['Kode Satker'] != null ? str(r['Kode Satker']) : null;
      const jenisBarang = str(r['Jenis Barang']);
      const namaBarang = str(r['Nama Barang']);
      const nup = r['NUP'] != null ? str(r['NUP']) : null;
      const qtyLuas = r['Qty/Luas'] != null && !isNaN(Number(r['Qty/Luas'])) ? Number(r['Qty/Luas']) : null;
      const satuan = str(r['Satuan']);
      const lokasi = str(r['Lokasi']);
      const dokumenKepemilikan = str(r['Dokumen Kepemilikan']);
      let permasalahan = str(r['Permasalahan']);
      const tinjutSebelumnya = str(r['Tindak Lanjut Sebelumnya']);
      const tinjutKemdiktisaintek = str(r['Tindak Lanjut Kemdiktisaintek']);
      const rencanaTinjut = str(r['Rencana tindak lanjut']);
      const jenisPengelolaan = str(r['Jenis Pengelolaan']);
      let kategoriKasus = 'Administrasi';
      const jpLower = jenisPengelolaan.toLowerCase();
      if (jpLower.includes('pengamanan hukum')) {
        kategoriKasus = 'Perkara Hukum';
      } else if (
        jpLower.includes('pengamanan fisik') ||
        (jpLower.includes('pengawasan') && jpLower.includes('pengendalian'))
      ) {
        kategoriKasus = 'Sengketa';
      } else if (!jenisPengelolaan) {
        const rawKat = str(r['Kategori Kasus']);
        if (rawKat === 'Perkara Hukum' || rawKat === 'Sengketa') {
          kategoriKasus = rawKat;
        } else {
          kategoriKasus = 'Administrasi';
        }
      }
      const kategori1 = str(r['Kategori 1']);
      const kategori2 = str(r['Kategori 2']);
      const unitPj = str(r['Unit penanggung jawab']);
      const picSatker = str(r['PIC new']);
      const picBiroBmn = str(r['PIC Tim Biro Keuangan dan BMN']);
      const aktivitasRapat = str(r['Aktivitas rapat']);
      const periodeRaw = str(r['Periode']).toUpperCase();

      if (!namaSatker && !permasalahan) continue;
      satkerSet.add(namaSatker.toUpperCase());

      // Normalisasi Periode sesuai Power BI
      let periodeNorm = 'Proses';
      if (periodeRaw === '2025') {
        periodeNorm = '2025';
      } else if (periodeRaw === 'SMT I' || periodeRaw === 'SMT 1') {
        periodeNorm = 'SMT I';
      } else if (periodeRaw === 'SMT II' || periodeRaw === 'SMT 2') {
        periodeNorm = 'SMT II';
      }

      // Normalisasi Status: Selesai jika Periode = 2025 / SMT I / SMT II; Dalam Proses jika kosong
      const isSelesai = (periodeNorm === '2025' || periodeNorm === 'SMT I' || periodeNorm === 'SMT II');
      const dbStatus = isSelesai ? 'selesai' : 'sedang_ditindaklanjuti';

      if (isSelesai) statusCounts.Selesai++;
      else statusCounts.Proses++;

      periodeCounts[periodeNorm] = (periodeCounts[periodeNorm] || 0) + 1;
      kategoriCounts[kategoriKasus] = (kategoriCounts[kategoriKasus] || 0) + 1;

      // Isi deskripsi representatif jika baris rekapitulasi kuantitas
      if (!permasalahan) {
        if (qtyLuas) {
          permasalahan = `Administrasi Pengelolaan BMN / Kuantitas Aset (${qtyLuas} ${satuan || 'item'}) pada ${namaSatker}`;
        } else {
          permasalahan = `Administrasi Pengelolaan BMN pada ${namaSatker}`;
        }
      }

      // Prioritas & issue_type
      let priority = 'sedang';
      let issueType = 'administrasi';
      if (kategoriKasus === 'Perkara Hukum') {
        priority = 'mendesak';
        issueType = 'perkara_hukum';
      } else if (kategoriKasus === 'Sengketa') {
        priority = 'tinggi';
        issueType = 'sengketa_tanah';
      }

      // Format judul
      let issueTitle = permasalahan.replace(/\r?\n/g, ' ').slice(0, 120);
      if (namaBarang && !issueTitle.toLowerCase().includes(namaBarang.toLowerCase())) {
        issueTitle = `[${namaSatker}] ${namaBarang}: ${issueTitle}`;
      } else {
        issueTitle = `[${namaSatker}] ${issueTitle}`;
      }

      // Cari atau buat aset terkait
      const asset = await getOrCreateCampusAsset(client, namaSatker, kodeSatker, jenisBarang);
      const assetId = asset ? asset.id : 1;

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

      const issueRes = await client.query(insertIssueQuery, [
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
        periodeNorm,
        JSON.stringify(r),
      ]);

      const issueId = issueRes.rows[0].id;
      countIssues++;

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

    console.log(`\n=== SUKSES SINKRONISASI 875 DATA KASUS BMN ===`);
    console.log(`✓ Total Permasalahan Diimpor     : ${countIssues} kasus (Target: 875)`);
    console.log(`✓ Total Satker/Instansi Unik     : ${satkerSet.size} satker (Target: 150)`);
    console.log(`✓ Distribusi Kategori Kasus      :`, kategoriCounts);
    console.log(`✓ Distribusi Status              : Selesai = ${statusCounts.Selesai} (Target: 568), Proses = ${statusCounts.Proses} (Target: 307)`);
    console.log(`✓ Distribusi Periode             :`, periodeCounts);
    console.log(`✓ Total Log issue_progress       : ${countProgress} log`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Terjadi kesalahan selama sinkronisasi:', error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runSync();
