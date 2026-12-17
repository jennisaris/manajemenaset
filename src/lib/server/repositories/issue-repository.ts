import { getOfficialSatker } from '@/lib/satker-data';
import { normalizeIssueTypeLabel, normalizePriorityLabel } from '@/lib/issue-format';
import 'server-only';
import { query, transaction } from '@/lib/server/db';
import type { AssetIssue, IssueProgress } from '@/lib/types';

function toNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function cleanText(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  return str ? str : null;
}

export function normalizeIssue(row: Record<string, unknown>): AssetIssue {
  const official = getOfficialSatker(row.source_kode_satker as string) || getOfficialSatker(row.source_satker as string);
  const cleanSatkerName = official ? official.nama_satker : ((row.source_satker as string | null) ?? null);
  const cleanKodeSatker = official ? official.kode_satker : ((row.source_kode_satker as string | null) ?? null);
  const sourceData = row.source_data && typeof row.source_data === 'object' ? (row.source_data as Record<string, unknown>) : null;

  let progresVal = toNullableNumber(row.progres_penyelesaian);
  if (progresVal === null && sourceData?.progres_penyelesaian !== undefined) {
    const rawProg = toNullableNumber(sourceData.progres_penyelesaian);
    if (rawProg !== null) {
      progresVal = rawProg <= 1 ? Math.round(rawProg * 10000) / 100 : rawProg;
    }
  }

  return {
    id: Number(row.id),
    asset_id: row.asset_id == null ? null : Number(row.asset_id),
    issue_title: String(row.issue_title ?? ''),
    issue_type: normalizeIssueTypeLabel(row.issue_type as string | null),
    priority: normalizePriorityLabel(row.priority as string | null),
    status: String(row.status ?? 'dicatat'),
    found_date: row.found_date ? String(row.found_date).slice(0, 10) : null,
    description: (row.description as string | null) ?? null,
    source_row_no: row.source_row_no == null ? null : Number(row.source_row_no),
    source_satker: cleanSatkerName,
    source_kode_satker: cleanKodeSatker,
    source_fingerprint: (row.source_fingerprint as string | null) ?? null,
    source_data: sourceData,
    jenis_satker: (row.jenis_satker as string | null) ?? null,
    jenis_barang: (row.jenis_barang as string | null) ?? null,
    nama_barang: (row.nama_barang as string | null) ?? null,
    nup: row.nup == null ? null : String(row.nup),
    qty_luas: toNullableNumber(row.qty_luas),
    satuan: (row.satuan as string | null) ?? null,
    lokasi: (row.lokasi as string | null) ?? null,
    dokumen_kepemilikan: (row.dokumen_kepemilikan as string | null) ?? null,
    tindak_lanjut_sebelumnya: (row.tindak_lanjut_sebelumnya as string | null) ?? null,
    tindak_lanjut_kemdiktisaintek: (row.tindak_lanjut_kemdiktisaintek as string | null) ?? null,
    rencana_tindak_lanjut: (row.rencana_tindak_lanjut as string | null) ?? null,
    kategori_kasus: (row.kategori_kasus as string | null) ?? null,
    jenis_pengelolaan: (row.jenis_pengelolaan as string | null) ?? null,
    kategori_1: (row.kategori_1 as string | null) ?? null,
    kategori_2: (row.kategori_2 as string | null) ?? null,
    unit_penanggung_jawab: (row.unit_penanggung_jawab as string | null) ?? null,
    pic_satker: (row.pic_satker as string | null) ?? null,
    pic_biro_bmn: (row.pic_biro_bmn as string | null) ?? null,
    aktivitas_rapat: (row.aktivitas_rapat as string | null) ?? null,
    periode: (row.periode as string | null) ?? (sourceData?.periode as string | null) ?? (sourceData?.Periode as string | null) ?? null,
    timeline: (row.timeline as string | null) ?? cleanText(sourceData?.timeline),
    bobot_penyelesaian: toNullableNumber(row.bobot_penyelesaian),
    progres_penyelesaian: progresVal,
    indikator_penyelesaian:
      (row.indikator_penyelesaian as string | null) ??
      cleanText(typeof sourceData?.indikator_penyelesaian === 'string' ? sourceData.indikator_penyelesaian.replace(/[\r\n]+/g, ' - ') : null),
  };
}

export function parseDocumentsJson(rawNames: unknown, rawPaths: unknown, rawUrls: unknown): {
  documents: { name: string; path?: string | null; url?: string | null }[];
  primaryName: string | null;
  primaryPath: string | null;
  primaryUrl: string | null;
} {
  let names: string[] = [];
  let paths: (string | null)[] = [];
  let urls: (string | null)[] = [];

  // Parse names
  if (typeof rawNames === 'string' && rawNames.trim()) {
    try {
      const parsed = JSON.parse(rawNames);
      if (Array.isArray(parsed)) names = parsed.map(String);
      else names = [rawNames];
    } catch {
      names = [rawNames];
    }
  } else if (Array.isArray(rawNames)) {
    names = rawNames.map(String);
  }

  // Parse paths
  if (typeof rawPaths === 'string' && rawPaths.trim()) {
    try {
      const parsed = JSON.parse(rawPaths);
      if (Array.isArray(parsed)) paths = parsed.map((p) => (p ? String(p) : null));
      else paths = [rawPaths];
    } catch {
      paths = [rawPaths];
    }
  } else if (Array.isArray(rawPaths)) {
    paths = rawPaths.map((p) => (p ? String(p) : null));
  }

  // Parse urls
  if (typeof rawUrls === 'string' && rawUrls.trim()) {
    try {
      const parsed = JSON.parse(rawUrls);
      if (Array.isArray(parsed)) urls = parsed.map((u) => (u ? String(u) : null));
      else urls = [rawUrls];
    } catch {
      urls = [rawUrls];
    }
  } else if (Array.isArray(rawUrls)) {
    urls = rawUrls.map((u) => (u ? String(u) : null));
  }

  const maxLen = Math.max(names.length, paths.length, urls.length);
  const documents: { name: string; path?: string | null; url?: string | null }[] = [];

  for (let i = 0; i < maxLen; i++) {
    const path = paths[i] ?? null;
    const name = names[i] || (path ? path.split('/').pop() : `Dokumen ${i + 1}`) || 'Dokumen Pendukung';
    const url = urls[i] ?? (path ? (path.startsWith('/uploads/') || path.startsWith('http') ? path : `/uploads/${path}`) : null);
    documents.push({ name, path, url });
  }

  return {
    documents,
    primaryName: documents[0]?.name ?? null,
    primaryPath: documents[0]?.path ?? null,
    primaryUrl: documents[0]?.url ?? null,
  };
}

export function normalizeIssueProgress(row: Record<string, unknown>): IssueProgress {
  const { documents, primaryName, primaryPath, primaryUrl } = parseDocumentsJson(
    row.document_name,
    row.document_path,
    row.document_url
  );

  return {
    id: Number(row.id),
    issue_id: Number(row.issue_id),
    progress_date: row.progress_date ? String(row.progress_date).slice(0, 10) : new Date().toISOString().slice(0, 10),
    progress_description: String(row.progress_description ?? ''),
    responsible_person: row.responsible_person as string | null,
    result_note: row.result_note as string | null,
    status: String(row.status ?? 'dicatat'),
    document_name: primaryName,
    document_path: primaryPath,
    document_url: primaryUrl,
    documents,
  };
}

export async function ensureIssueProgressUploadColumns(client?: { query: (text: string, params?: unknown[]) => Promise<unknown> }) {
  const runner = client ?? { query };
  await runner.query('alter table issue_progress add column if not exists document_name text');
  await runner.query('alter table issue_progress add column if not exists document_path text');
  await runner.query('alter table issue_progress add column if not exists document_url text');
  await runner.query('alter table issue_progress add column if not exists updated_at timestamptz');
}

let ensuredIssueExtendedColumns = false;

export async function ensureIssueExtendedColumns() {
  if (ensuredIssueExtendedColumns) return;
  await query('alter table asset_issues alter column asset_id drop not null');
  await query('alter table asset_issues add column if not exists periode text');
  await query('alter table asset_issues add column if not exists timeline text');
  await query('alter table asset_issues add column if not exists bobot_penyelesaian numeric');
  await query('alter table asset_issues add column if not exists progres_penyelesaian numeric');
  await query('alter table asset_issues add column if not exists indikator_penyelesaian text');
  ensuredIssueExtendedColumns = true;
}

export async function getIssuesFromDb(): Promise<AssetIssue[]> {
  await ensureIssueExtendedColumns();
  const { rows } = await query('select * from asset_issues order by id asc');
  return rows.map((row) => normalizeIssue(row));
}

export async function upsertIssueToDb(issue: AssetIssue, isNew = false): Promise<AssetIssue> {
  await ensureIssueExtendedColumns();
  const assetId = issue.asset_id !== null && issue.asset_id !== undefined && Number(issue.asset_id) > 0
    ? Number(issue.asset_id)
    : null;
  const foundDate = issue.found_date && String(issue.found_date).trim() ? String(issue.found_date).trim().slice(0, 10) : null;
  const issueType = normalizeIssueTypeLabel(issue.issue_type);
  const priority = normalizePriorityLabel(issue.priority);
  const description = cleanText(issue.description);
  const sourceKodeSatker = cleanText(issue.source_kode_satker);
  const sourceSatker = cleanText(issue.source_satker);
  const jenisSatker = cleanText(issue.jenis_satker);
  const jenisBarang = cleanText(issue.jenis_barang);
  const namaBarang = cleanText(issue.nama_barang);
  const nup = cleanText(issue.nup);
  const qtyLuas = toNullableNumber(issue.qty_luas);
  const satuan = cleanText(issue.satuan);
  const lokasi = cleanText(issue.lokasi);
  const dokumenKepemilikan = cleanText(issue.dokumen_kepemilikan);
  const tindakLanjutSebelumnya = cleanText(issue.tindak_lanjut_sebelumnya);
  const tindakLanjutKemdiktisaintek = cleanText(issue.tindak_lanjut_kemdiktisaintek);
  const rencanaTindakLanjut = cleanText(issue.rencana_tindak_lanjut);
  const timeline = cleanText(issue.timeline);
  const kategoriKasus = cleanText(issue.kategori_kasus);
  const jenisPengelolaan = cleanText(issue.jenis_pengelolaan);
  const kategori1 = cleanText(issue.kategori_1);
  const kategori2 = cleanText(issue.kategori_2);
  const unitPenanggungJawab = cleanText(issue.unit_penanggung_jawab);
  const picSatker = cleanText(issue.pic_satker);
  const periode = cleanText(issue.periode);
  const picBiroBmn = cleanText(issue.pic_biro_bmn);
  const aktivitasRapat = cleanText(issue.aktivitas_rapat);
  const bobotPenyelesaian = toNullableNumber(issue.bobot_penyelesaian);
  const progresPenyelesaian = toNullableNumber(issue.progres_penyelesaian);
  const indikatorPenyelesaian = cleanText(issue.indikator_penyelesaian);

  const sharedValues = [
    assetId,
    issue.issue_title,
    issueType,
    priority,
    issue.status,
    foundDate,
    description,
    sourceKodeSatker,
    sourceSatker,
    jenisSatker,
    jenisBarang,
    namaBarang,
    nup,
    qtyLuas,
    satuan,
    lokasi,
    dokumenKepemilikan,
    tindakLanjutSebelumnya,
    tindakLanjutKemdiktisaintek,
    rencanaTindakLanjut,
    timeline,
    kategoriKasus,
    jenisPengelolaan,
    kategori1,
    kategori2,
    unitPenanggungJawab,
    picSatker,
    periode,
    picBiroBmn,
    aktivitasRapat,
    bobotPenyelesaian,
    progresPenyelesaian,
    indikatorPenyelesaian,
  ];

  const { rows } = isNew
    ? await query(
        `insert into asset_issues (
          asset_id, issue_title, issue_type, priority, status, found_date, description,
          source_kode_satker, source_satker, jenis_satker, jenis_barang, nama_barang, nup,
          qty_luas, satuan, lokasi, dokumen_kepemilikan,
          tindak_lanjut_sebelumnya, tindak_lanjut_kemdiktisaintek, rencana_tindak_lanjut, timeline,
          kategori_kasus, jenis_pengelolaan, kategori_1, kategori_2,
          unit_penanggung_jawab, pic_satker, periode, pic_biro_bmn, aktivitas_rapat,
          bobot_penyelesaian, progres_penyelesaian, indikator_penyelesaian
        ) values (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33
        ) returning *`,
        sharedValues
      )
    : await query(
        `insert into asset_issues (
          id, asset_id, issue_title, issue_type, priority, status, found_date, description,
          source_kode_satker, source_satker, jenis_satker, jenis_barang, nama_barang, nup,
          qty_luas, satuan, lokasi, dokumen_kepemilikan,
          tindak_lanjut_sebelumnya, tindak_lanjut_kemdiktisaintek, rencana_tindak_lanjut, timeline,
          kategori_kasus, jenis_pengelolaan, kategori_1, kategori_2,
          unit_penanggung_jawab, pic_satker, periode, pic_biro_bmn, aktivitas_rapat,
          bobot_penyelesaian, progres_penyelesaian, indikator_penyelesaian
        ) values (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34
        )
        on conflict (id) do update set
          asset_id=excluded.asset_id,
          issue_title=excluded.issue_title,
          issue_type=excluded.issue_type,
          priority=excluded.priority,
          status=excluded.status,
          found_date=excluded.found_date,
          description=excluded.description,
          source_kode_satker=coalesce(excluded.source_kode_satker, asset_issues.source_kode_satker),
          source_satker=coalesce(excluded.source_satker, asset_issues.source_satker),
          jenis_satker=excluded.jenis_satker,
          jenis_barang=excluded.jenis_barang,
          nama_barang=excluded.nama_barang,
          nup=excluded.nup,
          qty_luas=excluded.qty_luas,
          satuan=excluded.satuan,
          lokasi=excluded.lokasi,
          dokumen_kepemilikan=excluded.dokumen_kepemilikan,
          tindak_lanjut_sebelumnya=excluded.tindak_lanjut_sebelumnya,
          tindak_lanjut_kemdiktisaintek=excluded.tindak_lanjut_kemdiktisaintek,
          rencana_tindak_lanjut=excluded.rencana_tindak_lanjut,
          timeline=excluded.timeline,
          kategori_kasus=excluded.kategori_kasus,
          jenis_pengelolaan=excluded.jenis_pengelolaan,
          kategori_1=excluded.kategori_1,
          kategori_2=excluded.kategori_2,
          unit_penanggung_jawab=excluded.unit_penanggung_jawab,
          pic_satker=excluded.pic_satker,
          periode=excluded.periode,
          pic_biro_bmn=excluded.pic_biro_bmn,
          aktivitas_rapat=excluded.aktivitas_rapat,
          bobot_penyelesaian=excluded.bobot_penyelesaian,
          progres_penyelesaian=excluded.progres_penyelesaian,
          indikator_penyelesaian=excluded.indikator_penyelesaian,
          updated_at=now()
        returning *`,
        [issue.id, ...sharedValues]
      );
  return normalizeIssue(rows[0]);
}

export async function deleteIssueFromDb(issueId: number): Promise<void> {
  await query('delete from asset_issues where id = $1', [issueId]);
}

export async function getIssueProgressFromDb(): Promise<IssueProgress[]> {
  await ensureIssueProgressUploadColumns();
  const { rows } = await query('select * from issue_progress order by progress_date desc, id desc');
  return rows.map((row) => normalizeIssueProgress(row));
}

export async function upsertIssueProgressToDb(progress: IssueProgress): Promise<IssueProgress> {
  return transaction(async (client) => {
    await ensureIssueProgressUploadColumns(client);

    let docName = progress.document_name !== undefined ? progress.document_name : null;
    let docPath = progress.document_path !== undefined ? progress.document_path : null;
    let docUrl = progress.document_url !== undefined ? progress.document_url : (docPath ? `/uploads/${docPath}` : null);

    if (Array.isArray(progress.documents) && progress.documents.length > 0) {
      const names = progress.documents.map((d) => d.name);
      const paths = progress.documents.map((d) => d.path ?? null);
      const urls = progress.documents.map((d) => d.url ?? (d.path ? `/uploads/${d.path}` : null));
      docName = JSON.stringify(names);
      docPath = JSON.stringify(paths);
      docUrl = JSON.stringify(urls);
    }

    if (progress.id && progress.id > 0) {
      const existing = await client.query('select id, document_name, document_path, document_url from issue_progress where id = $1', [progress.id]);
      if (existing.rowCount && existing.rowCount > 0) {
        const finalDocName = docName !== null ? docName : existing.rows[0].document_name;
        const finalDocPath = docPath !== null ? docPath : existing.rows[0].document_path;
        const finalDocUrl = docUrl !== null ? docUrl : (finalDocPath ? `/uploads/${finalDocPath}` : existing.rows[0].document_url);

        const { rows } = await client.query(
          `update issue_progress 
           set progress_date = $2, 
               progress_description = $3, 
               responsible_person = $4, 
               result_note = $5, 
               status = $6, 
               document_name = $7, 
               document_path = $8, 
               document_url = $9,
               updated_at = now()
           where id = $1
           returning *`,
          [
            progress.id,
            progress.progress_date,
            progress.progress_description,
            progress.responsible_person ?? null,
            progress.result_note ?? null,
            progress.status,
            finalDocName ?? null,
            finalDocPath ?? null,
            finalDocUrl ?? null,
          ]
        );
        return normalizeIssueProgress(rows[0]);
      }
    }
    const { rows } = await client.query(
      'insert into issue_progress (issue_id, progress_date, progress_description, responsible_person, result_note, status, document_name, document_path, document_url) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *',
      [progress.issue_id, progress.progress_date, progress.progress_description, progress.responsible_person ?? null, progress.result_note ?? null, progress.status, docName ?? null, docPath ?? null, docUrl ?? null]
    );
    return normalizeIssueProgress(rows[0]);
  });
}

export async function deleteIssueProgressFromDb(id: number): Promise<boolean> {
  const res = await query('delete from issue_progress where id = $1', [id]);
  return (res.rowCount ?? 0) > 0;
}

