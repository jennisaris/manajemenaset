import pg from 'pg';
import fs from 'fs';
import xlsx from 'xlsx';

let envFile = fs.readFileSync('.env.local', 'utf8');
let dbUrl = '';
for (const line of envFile.split('\n')) {
  if (line.trim().startsWith('DATABASE_URL=')) {
    dbUrl = line.trim().substring('DATABASE_URL='.length).trim();
    if (dbUrl.startsWith('"') && dbUrl.endsWith('"')) dbUrl = dbUrl.slice(1, -1);
    break;
  }
}

const { Pool } = pg;
const pool = new Pool({ connectionString: dbUrl });

async function main() {
  console.log('=== Step 1: Read Mapping Satker.xlsx ===');
  const excelPath = 'd:/2026/DIKTI/APLIKASI MANAJEMEN ASET/Mapping Satker.xlsx';
  const wb = xlsx.readFile(excelPath);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const excelRows = xlsx.utils.sheet_to_json(sheet);
  console.log(`Read ${excelRows.length} rows from Excel.`);

  const officialSatkers = excelRows.map((r, idx) => {
    const rawCode = String(r['KODE SATKER'] || '').trim();
    const code6 = rawCode.padStart(6, '0');
    const name = String(r['NAMA SATKER'] || '').trim();
    const unitUtama = String(r['UNIT UTAMA'] || '').trim();
    const no = Number(r['NO']) || (idx + 1);
    return { no, code6, name, unitUtama };
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Ensure table satker has unit_utama column
    await client.query(`
      CREATE TABLE IF NOT EXISTS satker (
        id bigserial primary key,
        kode_satker text not null unique,
        nama_satker text not null,
        unit_utama text,
        created_at timestamptz not null default now()
      );
    `);

    // Check if unit_utama column exists
    const colRes = await client.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'satker' AND column_name = 'unit_utama'
    `);
    if (colRes.rows.length === 0) {
      await client.query(`ALTER TABLE satker ADD COLUMN unit_utama text;`);
      console.log('Added unit_utama column to table satker.');
    }

    // 2. Clear old satker and insert exact 153 official satkers
    await client.query('DELETE FROM satker');
    for (const s of officialSatkers) {
      await client.query(`
        INSERT INTO satker (id, kode_satker, nama_satker, unit_utama, created_at)
        VALUES ($1, $2, $3, $4, NOW())
      `, [s.no, s.code6, s.name, s.unitUtama]);
    }
    console.log(`Inserted ${officialSatkers.length} official satkers into table satker.`);

    // 3. Update assets: normalize nama_satker & campus_name based on 6-digit kode_satker
    console.log('=== Step 2: Normalizing assets table ===');
    const officialCodeMap = new Map(officialSatkers.map(s => [s.code6, s.name]));

    // Update assets where 6-digit code can be extracted
    let updatedAssetsCount = 0;
    for (const [code6, officialName] of officialCodeMap.entries()) {
      const res = await client.query(`
        UPDATE assets 
        SET nama_satker = $1,
            campus_name = $1
        WHERE (
          kode_satker = $2 
          OR kode_satker LIKE '%' || $2 || '%'
          OR kode_satker LIKE '139%00' || $2 || '%'
        )
      `, [officialName, code6]);
      updatedAssetsCount += res.rowCount;
    }
    console.log(`Updated assets rows: ${updatedAssetsCount} references updated.`);

    // 4. Update asset_issues: normalize source_kode_satker and source_satker
    console.log('=== Step 3: Normalizing asset_issues table ===');
    let updatedIssuesCount = 0;
    for (const [code6, officialName] of officialCodeMap.entries()) {
      const res = await client.query(`
        UPDATE asset_issues
        SET source_kode_satker = $1,
            source_satker = $2
        WHERE source_kode_satker = $1
           OR LOWER(source_satker) = LOWER($2)
      `, [code6, officialName]);
      updatedIssuesCount += res.rowCount;
    }

    // Handle known variations in asset_issues
    const variations = [
      {
        matchName: '%veteran%yogyakarta%',
        code6: '693375',
        officialName: 'UNIVERSITAS PEMBANGUNAN NASIONAL VETERAN YOGYAKARTA'
      },
      {
        matchName: '%veteran%jawa timur%',
        code6: '693376',
        officialName: 'UNIVERSITAS PEMBANGUNAN NASIONAL VETERAN JAWA TIMUR'
      },
      {
        matchName: '%veteran%jakarta%',
        code6: '693372',
        officialName: 'UNIVERSITAS PEMBANGUNAN NASIONAL VETERAN JAKARTA'
      },
      {
        matchName: '%seni indonesia bali%',
        code6: '693406',
        officialName: 'INSTITUT SENI INDONESIA DENPASAR'
      },
      {
        matchName: '%lldikti%xviii%',
        code6: '693206',
        officialName: 'LEMBAGA LAYANAN PENDIDIKAN TINGGI WILAYAH IV BANDUNG'
      },
      {
        matchName: '%banten%',
        code6: '693206',
        officialName: 'LEMBAGA LAYANAN PENDIDIKAN TINGGI WILAYAH IV BANDUNG'
      }
    ];

    for (const v of variations) {
      const res = await client.query(`
        UPDATE asset_issues
        SET source_kode_satker = $1,
            source_satker = $2
        WHERE LOWER(source_satker) LIKE $3
      `, [v.code6, v.officialName, v.matchName]);
      if (res.rowCount > 0) {
        console.log(`Normalized ${res.rowCount} issue rows matching ${v.matchName} -> [${v.code6}] ${v.officialName}`);
      }
    }

    // Also link any remaining issues via their linked asset
    const linkRes = await client.query(`
      UPDATE asset_issues ai
      SET source_kode_satker = substring(a.kode_satker from '6[0-9]{5}'),
          source_satker = a.nama_satker
      FROM assets a
      WHERE ai.asset_id = a.id
        AND (ai.source_kode_satker IS NULL OR ai.source_kode_satker = '')
        AND a.nama_satker IS NOT NULL
    `);
    console.log(`Linked issues via assets: ${linkRes.rowCount} rows.`);

    await client.query('COMMIT');
    console.log('Database transaction COMMITTED successfully.');

    // 5. Update db/export/satker.json
    console.log('=== Step 4: Exporting to db/export/satker.json ===');
    const satkerJsonPath = 'db/export/satker.json';
    const satkerExportList = officialSatkers.map(s => ({
      id: s.no,
      kode_satker: s.code6,
      nama_satker: s.name,
      unit_utama: s.unitUtama
    }));
    fs.writeFileSync(satkerJsonPath, JSON.stringify(satkerExportList, null, 2), 'utf8');
    console.log(`Exported ${satkerExportList.length} satkers to ${satkerJsonPath}`);

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error during migration, rolled back:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(console.error);
