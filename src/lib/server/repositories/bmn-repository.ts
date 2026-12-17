import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { query } from '@/lib/server/db';
import { logger } from '@/lib/server/logger';
import type { BmnAssetItem, BmnCategoryType } from '@/lib/types';

const categoryJsonMap: Record<BmnCategoryType, string> = {
  alat_angkutan: 'bmn_alat_angkutan.json',
  khusus_tik: 'bmn_khusus_tik.json',
  non_tik: 'bmn_non_tik.json',
};

function getBmnFromJson(category: BmnCategoryType): BmnAssetItem[] {
  const fileName = categoryJsonMap[category];
  const jsonPath = resolve(process.cwd(), 'db', 'export', fileName);
  if (!existsSync(jsonPath)) return [];
  try {
    return JSON.parse(readFileSync(jsonPath, 'utf8')) as BmnAssetItem[];
  } catch (err) {
    logger.warn(`Gagal membaca ${fileName}`, 'bmn', {
      error: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}

export async function getBmnAssetsFromDb(
  category: BmnCategoryType,
  kodeSatker?: string | null,
  universityName?: string | null
): Promise<BmnAssetItem[]> {
  let items: BmnAssetItem[] = [];
  try {
    if (kodeSatker) {
      const res = await query<BmnAssetItem>(
        `select id, jenis_bmn, kode_satker, nama_satker, kode_barang, nup, nama_barang,
                status_bmn, merk, tipe, kondisi, umur_aset, intra_extra, henti_guna, status_sbsn,
                latitude, longitude, alamat_lokasi, created_at, updated_at
         from bmn_items
         where category = $1
           and (kode_satker = $2 or ($3::text is not null and lower(nama_satker) = lower($3::text)))
           and is_deleted = 0
         order by id desc`,
        [category, kodeSatker, universityName || null]
      );
      if (res.rows && res.rows.length > 0) {
        items = res.rows;
      }
    } else {
      const res = await query<BmnAssetItem>(
        `select id, jenis_bmn, kode_satker, nama_satker, kode_barang, nup, nama_barang,
                status_bmn, merk, tipe, kondisi, umur_aset, intra_extra, henti_guna, status_sbsn,
                latitude, longitude, alamat_lokasi, created_at, updated_at
         from bmn_items
         where category = $1
           and is_deleted = 0
         order by id desc`,
        [category]
      );
      if (res.rows && res.rows.length > 0) {
        items = res.rows;
      }
    }
  } catch (err) {
    logger.warn(`Gagal mengambil data ${category} dari PostgreSQL bmn_items, menggunakan fallback JSON`, 'bmn', {
      error: err instanceof Error ? err.message : String(err),
    });
  }

  if (items.length === 0) {
    items = getBmnFromJson(category);
  }

  if (kodeSatker || universityName) {
    return items.filter(
      (item) =>
        (kodeSatker && item.kode_satker === kodeSatker) ||
        (universityName && item.nama_satker?.toLowerCase() === universityName.toLowerCase())
    );
  }

  return items;
}

export async function upsertBmnAssetToDb(
  category: BmnCategoryType,
  item: Partial<BmnAssetItem>,
  operatorKodeSatker?: string | null
): Promise<BmnAssetItem> {
  if (item.id && item.id > 0) {
    // Update
    const satkerClause = operatorKodeSatker ? ` and kode_satker = $20` : '';
    const params: unknown[] = [
      category,
      item.jenis_bmn || null,
      item.kode_satker || null,
      item.nama_satker || null,
      item.kode_barang || null,
      item.nup || null,
      item.nama_barang || 'Aset BMN',
      item.status_bmn || 'Aktif',
      item.merk || null,
      item.tipe || null,
      item.kondisi || 'Baik',
      item.umur_aset ?? 0,
      item.intra_extra || 'Intra',
      item.henti_guna || 'Tidak',
      item.status_sbsn || null,
      item.latitude ?? null,
      item.longitude ?? null,
      item.alamat_lokasi || null,
      item.id,
    ];
    if (operatorKodeSatker) {
      params.push(operatorKodeSatker);
    }
    const res = await query<BmnAssetItem>(
      `update bmn_items
       set category = $1, jenis_bmn = $2, kode_satker = $3, nama_satker = $4, kode_barang = $5, nup = $6,
           nama_barang = $7, status_bmn = $8, merk = $9, tipe = $10, kondisi = $11,
           umur_aset = $12, intra_extra = $13, henti_guna = $14, status_sbsn = $15,
           latitude = $16, longitude = $17, alamat_lokasi = $18,
           updated_at = now()
       where id = $19 and is_deleted = 0${satkerClause}
       returning id, jenis_bmn, kode_satker, nama_satker, kode_barang, nup, nama_barang,
                 status_bmn, merk, tipe, kondisi, umur_aset, intra_extra, henti_guna, status_sbsn,
                 latitude, longitude, alamat_lokasi, created_at, updated_at`,
      params
    );
    if (res.rows[0]) return res.rows[0];
    if (operatorKodeSatker && (!res.rows || res.rows.length === 0)) {
      throw new Error('Aset BMN tidak ditemukan atau Anda tidak memiliki izin untuk mengubah aset ini.');
    }
  }

  // Insert
  const res = await query<BmnAssetItem>(
    `insert into bmn_items (
       category, jenis_bmn, kode_satker, nama_satker, kode_barang, nup, nama_barang,
       status_bmn, merk, tipe, kondisi, umur_aset, intra_extra, henti_guna, status_sbsn,
       latitude, longitude, alamat_lokasi
     )
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
     returning id, jenis_bmn, kode_satker, nama_satker, kode_barang, nup, nama_barang,
               status_bmn, merk, tipe, kondisi, umur_aset, intra_extra, henti_guna, status_sbsn,
               latitude, longitude, alamat_lokasi, created_at, updated_at`,
    [
      category,
      item.jenis_bmn || null,
      item.kode_satker || null,
      item.nama_satker || null,
      item.kode_barang || null,
      item.nup || null,
      item.nama_barang || 'Aset BMN',
      item.status_bmn || 'Aktif',
      item.merk || null,
      item.tipe || null,
      item.kondisi || 'Baik',
      item.umur_aset ?? 0,
      item.intra_extra || 'Intra',
      item.henti_guna || 'Tidak',
      item.status_sbsn || null,
      item.latitude ?? null,
      item.longitude ?? null,
      item.alamat_lokasi || null,
    ]
  );

  return res.rows[0];
}

export async function deleteBmnAssetFromDb(
  category: BmnCategoryType,
  id: number,
  operatorKodeSatker?: string | null
): Promise<boolean> {
  const satkerClause = operatorKodeSatker ? ` and kode_satker = $3` : '';
  const params: unknown[] = [id, category];
  if (operatorKodeSatker) params.push(operatorKodeSatker);

  const res = await query(
    `update bmn_items set is_deleted = 1, updated_at = now() where id = $1 and category = $2 and is_deleted = 0${satkerClause}`,
    params
  );
  return (res.rowCount ?? 0) > 0;
}

export async function getBmnItemByIdFromDb(
  category: BmnCategoryType,
  id: number
): Promise<BmnAssetItem | null> {
  try {
    const res = await query<BmnAssetItem>(
      `select id, jenis_bmn, kode_satker, nama_satker, kode_barang, nup, nama_barang,
              status_bmn, merk, tipe, kondisi, umur_aset, intra_extra, henti_guna, status_sbsn,
              latitude, longitude, alamat_lokasi, created_at, updated_at
       from bmn_items
       where id = $1 and category = $2 and is_deleted = 0
       limit 1`,
      [id, category]
    );
    if (res.rows[0]) return res.rows[0];
  } catch (err) {
    logger.warn(`Gagal mengambil detail ${category} #${id} dari PostgreSQL bmn_items`, 'bmn', {
      error: err instanceof Error ? err.message : String(err),
    });
  }

  const fallback = getBmnFromJson(category).find((item) => Number(item.id) === id);
  return fallback ?? null;
}
