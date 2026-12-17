import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { query } from '@/lib/server/db';
import type { Satker } from '@/lib/types';
import { createTtlCache } from '@/lib/server/cache';

let cachedSatkerJson: Satker[] | null = null;
const satkerCache = createTtlCache<string, Satker[]>(300000); // 5 min TTL

export function invalidateSatkerCache() {
  satkerCache.invalidateAll();
}

function getSatkerFromJson(): Satker[] {
  if (cachedSatkerJson) return cachedSatkerJson;
  const jsonPath = resolve(process.cwd(), 'db', 'export', 'satker.json');
  if (!existsSync(jsonPath)) return [];
  try {
    const data = JSON.parse(readFileSync(jsonPath, 'utf8')) as Satker[];
    cachedSatkerJson = data;
    return data;
  } catch (err) {
    console.error('Gagal membaca satker.json:', err);
    return [];
  }
}

export async function getSatkerListFromDb(): Promise<Satker[]> {
  return satkerCache.getOrFetch('satker_list_all', async () => {
    try {
      const res = await query<Satker>(
        `select id, kode_satker, nama_satker, unit_utama from satker order by kode_satker asc`
      );
      if (res.rows && res.rows.length > 0) {
        return res.rows.map((r) => ({
          id: Number(r.id),
          kode_satker: String(r.kode_satker),
          nama_satker: String(r.nama_satker),
          unit_utama: r.unit_utama ?? null,
        }));
      }
    } catch (err) {
      console.warn('Gagal mengambil data Satker dari PostgreSQL, menggunakan fallback JSON:', err);
    }
    return getSatkerFromJson();
  });
}

export async function createSatkerInDb(input: {
  kode_satker: string;
  nama_satker: string;
  unit_utama?: string | null;
}): Promise<Satker> {
  const kode = input.kode_satker.trim();
  const nama = input.nama_satker.trim();
  const unitUtama = input.unit_utama?.trim() || null;

  const { rows } = await query<Satker>(
    `insert into satker (kode_satker, nama_satker, unit_utama)
     values ($1, $2, $3)
     returning id, kode_satker, nama_satker, unit_utama`,
    [kode, nama, unitUtama]
  );
  invalidateSatkerCache();
  return {
    id: Number(rows[0].id),
    kode_satker: String(rows[0].kode_satker),
    nama_satker: String(rows[0].nama_satker),
    unit_utama: rows[0].unit_utama ?? null,
  };
}

export async function updateSatkerInDb(input: {
  id: number;
  kode_satker: string;
  nama_satker: string;
  unit_utama?: string | null;
}): Promise<Satker | null> {
  const kode = input.kode_satker.trim();
  const nama = input.nama_satker.trim();
  const unitUtama = input.unit_utama?.trim() || null;

  const { rows } = await query<Satker>(
    `update satker
     set kode_satker = $2,
         nama_satker = $3,
         unit_utama = $4
     where id = $1
     returning id, kode_satker, nama_satker, unit_utama`,
    [input.id, kode, nama, unitUtama]
  );
  if (!rows.length) return null;
  invalidateSatkerCache();
  return {
    id: Number(rows[0].id),
    kode_satker: String(rows[0].kode_satker),
    nama_satker: String(rows[0].nama_satker),
    unit_utama: rows[0].unit_utama ?? null,
  };
}

export async function deleteSatkerFromDb(id: number): Promise<Satker | null> {
  const { rows } = await query<Satker>(
    `delete from satker where id = $1 returning id, kode_satker, nama_satker, unit_utama`,
    [id]
  );
  if (!rows.length) return null;
  invalidateSatkerCache();
  return {
    id: Number(rows[0].id),
    kode_satker: String(rows[0].kode_satker),
    nama_satker: String(rows[0].nama_satker),
    unit_utama: rows[0].unit_utama ?? null,
  };
}
