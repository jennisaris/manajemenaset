import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/session';
import { validateUploadFile } from '@/lib/server/validation';
import { requireCsrf } from '@/lib/server/csrf-guard';
import { recordActivityLog } from '@/lib/server/local-repository';

function safePart(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '') || 'file';
}

export async function POST(request: Request) {
  const csrfError = await requireCsrf();
  if (csrfError) return csrfError;

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const form = await request.formData();
  const file = form.get('file');
  const folder = safePart(String(form.get('folder') ?? 'general'));
  if (!(file instanceof File)) return NextResponse.json({ error: 'File wajib diisi.' }, { status: 400 });

  const validation = validateUploadFile(file);
  if (!validation.success) {
    const isSizeError = validation.error.toLowerCase().includes('melebihi batas');
    return NextResponse.json({ error: validation.error }, { status: isSizeError ? 413 : 400 });
  }

  const { extension } = validation.data;
  const buffer = Buffer.from(await file.arrayBuffer());

  // Magic Bytes binary verification
  if (extension === '.pdf') {
    const header = buffer.slice(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      return NextResponse.json({ error: 'Berkas PDF tidak valid (header signature rusak/palsu).' }, { status: 400 });
    }
  } else if (extension === '.png') {
    if (buffer.length < 8 || buffer[0] !== 0x89 || buffer[1] !== 0x50 || buffer[2] !== 0x4E || buffer[3] !== 0x47) {
      return NextResponse.json({ error: 'Berkas PNG tidak valid (header signature rusak/palsu).' }, { status: 400 });
    }
  } else if (extension === '.jpg' || extension === '.jpeg') {
    if (buffer.length < 3 || buffer[0] !== 0xFF || buffer[1] !== 0xD8 || buffer[2] !== 0xFF) {
      return NextResponse.json({ error: 'Berkas JPEG tidak valid (header signature rusak/palsu).' }, { status: 400 });
    }
  }

  const filename = `${Date.now()}-${crypto.randomUUID()}-${safePart(file.name.replace(/\.[^.]+$/, ''))}${extension}`;
  const relativePath = path.posix.join(folder, filename);
  const uploadRoot = path.join(process.cwd(), 'storage', 'uploads');
  const fullPath = path.resolve(uploadRoot, ...relativePath.split('/'));
  const relativeRoot = path.relative(uploadRoot, fullPath);
  if (relativeRoot.startsWith('..') || path.isAbsolute(relativeRoot)) return NextResponse.json({ error: 'Path upload tidak valid.' }, { status: 400 });

  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, buffer);

  await recordActivityLog({
    actor: user,
    action: 'UPLOAD',
    module: 'LAMPIRAN',
    entityId: relativePath,
    description: `Mengunggah berkas "${file.name}" ke folder ${folder}`,
    metadata: {
      original_name: file.name,
      folder,
      size_bytes: file.size,
      extension,
      path: relativePath,
    },
    request,
  });

  return NextResponse.json({ path: relativePath, publicUrl: `/uploads/${relativePath}` });
}
