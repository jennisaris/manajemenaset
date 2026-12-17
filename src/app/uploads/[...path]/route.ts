import 'server-only';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/session';
import { sanitizeDownloadFilename } from '@/lib/storage';

const MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.csv': 'text/csv',
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  // 1. Authenticate user session
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized. Silakan masuk untuk mengakses berkas ini.' },
      { status: 401 }
    );
  }

  // 2. Resolve safe path inside storage/uploads
  const resolvedParams = await params;
  const pathParts = resolvedParams.path;
  if (!pathParts || !Array.isArray(pathParts) || pathParts.length === 0) {
    return NextResponse.json({ error: 'Path berkas wajib diisi.' }, { status: 400 });
  }

  const storageRoot = path.join(process.cwd(), 'storage', 'uploads');
  const fullPath = path.resolve(storageRoot, ...pathParts);
  const relativeToStorage = path.relative(storageRoot, fullPath);

  // Prevent path traversal
  if (relativeToStorage.startsWith('..') || path.isAbsolute(relativeToStorage)) {
    return NextResponse.json({ error: 'Path traversal tidak diizinkan.' }, { status: 403 });
  }

  let finalFilePath = fullPath;
  if (!existsSync(finalFilePath)) {
    // Fallback to public/uploads during migration if file not yet copied
    const fallbackPath = path.resolve(process.cwd(), 'public', 'uploads', ...pathParts);
    if (existsSync(fallbackPath)) {
      finalFilePath = fallbackPath;
    } else {
      return NextResponse.json({ error: 'Berkas tidak ditemukan.' }, { status: 404 });
    }
  }

  // 3. Read file and send with safe headers
  try {
    const fileBuffer = await readFile(finalFilePath);
    const ext = path.extname(finalFilePath).toLowerCase();
    const contentType = MIME_MAP[ext] || 'application/octet-stream';

    const url = new URL(request.url);
    const downloadParam = url.searchParams.get('download');
    const isDownload = downloadParam === '1' || downloadParam === 'true';

    const headers: Record<string, string> = {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600',
    };

    if (isDownload) {
      const requestedFilename = url.searchParams.get('filename');
      const fallbackFilename = path.basename(finalFilePath);
      const safeName = sanitizeDownloadFilename(requestedFilename, fallbackFilename);
      const asciiFallback = safeName.replace(/[^\x20-\x7e]/g, '_');
      headers['Content-Disposition'] = `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(safeName)}`;
    }

    return new Response(fileBuffer, {
      status: 200,
      headers,
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'Gagal membaca berkas.', details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

