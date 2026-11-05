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

function normalizeText(val) {
  if (val == null) return '';
  return String(val)
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function str(val) {
  if (val == null) return '';
  return String(val).trim();
}

function makeSignatures(satker, barang, nup, permasalahan) {
  const normSatker = normalizeText(satker);
  const normNup = normalizeText(nup);
  const normDesc = normalizeText(permasalahan);

  const signs = [];
  if (normSatker && normDesc) {
    signs.push(`SD:${normSatker}:::${normDesc}`);
    signs.push(`SD60:${normSatker}:::${normDesc.slice(0, 60)}`);
    if (normNup && normNup !== '-' && normNup !== 'null') {
      signs.push(`SN:${normSatker}:::${normNup}:::${normDesc.slice(0, 40)}`);
    }
  }
  return signs;
}

// Helper mencari atau membuat aset representatif kampus
async function getOrCreateCampusAsset(client, satkerName, kodeSatker, jenisBarang = 'Tanah') {
  const cleanName = (satkerName || '').trim();
  if (!cleanName) return null;

  // 1. Cari aset di database yang cocok berdasarkan nama satker atau kode satker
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

  // 2. Buat aset representatif jika belum ada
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

async function run() {
  const client = await pool.connect();
  try {
    console.log('=== MEMULAI PROSES PENAMBAHAN DATA PERMASALAHAN BMN ===');
    console.log(`Membaca dokumen: ${excelPath}`);

    // 1. Query data yang sudah ada di database
    const dbRes = await client.query(`
      SELECT id, source_row_no, source_satker, nama_barang, nup, description
      FROM asset_issues
    `);
    const existingCount = dbRes.rows.length;
    console.log(`Jumlah data eksisting di database: ${existingCount} kasus`);

    const dbSignSet = new Set();
    const dbSatkerDescMap = new Map();

    for (const row of dbRes.rows) {
      const satker = row.source_satker || '';
      const barang = row.nama_barang || '';
      const nup = row.nup || '';
      const desc = row.description || '';
      const signs = makeSignatures(satker, barang, nup, desc);
      for (const s of signs) dbSignSet.add(s);

      const normSatker = normalizeText(satker);
      if (!dbSatkerDescMap.has(normSatker)) {
        dbSatkerDescMap.set(normSatker, []);
      }
      dbSatkerDescMap.get(normSatker).push({
        id: row.id,
        nup: normalizeText(nup),
        desc: normalizeText(desc),
      });
    }

    // 2. Baca file Excel
    const wb = xlsx.readFile(excelPath);
    const excelRows = xlsx.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    console.log(`Jumlah baris data pada Excel: ${excelRows.length} baris`);

    // 3. Tentukan baris data tambahan yang baru
    const itemsToInsert = [];
    let skippedExisting = 0;
    let skippedEmpty = 0;

    for (const r of excelRows) {
      const satker = str(r['Satker/Instansi'] || r['Nama Satker']);
      const permasalahan = str(r['Permasalahan']);
      const nup = r['NUP'] != null ? str(r['NUP']) : '';
      const barang = str(r['Nama Barang']);

      if (!satker && !permasalahan) {
        skippedEmpty++;
        continue;
      }

      const normSatker = normalizeText(satker);
      const normNup = normalizeText(nup);
      const normDesc = normalizeText(permasalahan);

      if (!normDesc) {
        skippedEmpty++;
        continue;
      }

      const signs = makeSignatures(satker, barang, nup, permasalahan);
      let matched = false;
      for (const s of signs) {
        if (dbSignSet.has(s)) {
          matched = true;
          break;
        }
      }

      if (!matched && dbSatkerDescMap.has(normSatker)) {
        const candidates = dbSatkerDescMap.get(normSatker);
        for (const c of candidates) {
          if (normNup && normNup !== '-' && c.nup === normNup) {
            matched = true;
            break;
          }
          if (normDesc.length >= 30 && c.desc.length >= 30) {
            const headA = normDesc.slice(0, 40);
            const headB = c.desc.slice(0, 40);
            if (c.desc.includes(headA) || normDesc.includes(headB)) {
              matched = true;
              break;
            }
          }
        }
      }

      if (matched) {
        skippedExisting++;
      } else {
        itemsToInsert.push(r);
        // Tambahkan ke sign set agar tidak terjadi duplikasi internal jika ada baris duplikat di Excel
        for (const s of signs) dbSignSet.add(s);
      }
    }

    console.log(`\nVerifikasi Pra-Insert:`);
    console.log(`- Data yang sudah ada (diabaikan) : ${skippedExisting} baris`);
    console.log(`- Baris kosong/tanpa masalah (diabaikan): ${skippedEmpty} baris`);
    console.log(`- Data tambahan yang AKAN DI-INSERT: ${itemsToInsert.length} baris`);

    // 4. Eksekusi INSERT dalam Transaksi Database
    await client.query('BEGIN');

    let insertedIssues = 0;
    let insertedProgress = 0;

    for (const r of itemsToInsert) {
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

      // Cari atau buat aset terkait
      const asset = await getOrCreateCampusAsset(client, namaSatker, kodeSatker, jenisBarang);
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
        issueType = 'sengketa';
      } else if (kategoriKasus.toLowerCase().includes('sengketa')) {
        issueType = 'sengketa_tanah';
      }

      // Format judul issue
      let issueTitle = permasalahan.replace(/\r?\n/g, ' ').slice(0, 120);
      if (namaBarang && !issueTitle.toLowerCase().includes(namaBarang.toLowerCase())) {
        issueTitle = `[${namaSatker}] ${namaBarang}: ${issueTitle}`;
      } else {
        issueTitle = `[${namaSatker}] ${issueTitle}`;
      }

      const insertQuery = `
        insert into asset_issues (
          asset_id, issue_title, issue_type, priority, status, description,
          source_row_no, source_satker, source_kode_satker, jenis_satker, jenis_barang, nama_barang,
          nup, qty_luas, satuan, lokasi, dokumen_kepemilikan,
          tindak_lanjut_sebelumnya, tindak_lanjut_kemdiktisaintek, rencana_tindak_lanjut,
          kategori_kasus, jenis_pengelolaan, kategori_1, kategori_2,
          unit_penanggung_jawab, pic_satker, pic_biro_bmn, aktivitas_rapat,
          source_data, created_at, updated_at
        ) values (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11, $12,
          $13, $14, $15, $16, $17,
          $18, $19, $20,
          $21, $22, $23, $24,
          $25, $26, $27, $28,
          $29, now(), now()
        ) returning id
      `;

      const insertRes = await client.query(insertQuery, [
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
        JSON.stringify(r),
      ]);

      const issueId = insertRes.rows[0].id;
      insertedIssues++;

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
        insertedProgress++;
      }
    }

    await client.query('COMMIT');

    console.log(`\n=== SUKSES EKSEKUSI PENAMBAHAN DATA ===`);
    console.log(`- Kasus Baru Berhasil Di-insert : ${insertedIssues} baris`);
    console.log(`- Riwayat Progres Baru Dibuat   : ${insertedProgress} log`);

    const finalCountRes = await client.query('SELECT count(*)::int as count FROM asset_issues');
    console.log(`- Total Akhir asset_issues di DB: ${finalCountRes.rows[0].count} kasus (Sebelumnya: ${existingCount})`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Terjadi kesalahan selama proses insert:', error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(console.error);
