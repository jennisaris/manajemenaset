import assert from 'node:assert/strict';
import test from 'node:test';
import { createDownloadUrl, sanitizeDownloadFilename } from '../src/lib/storage';

test('createDownloadUrl appends download=1 and encoded filename for local /uploads URLs', () => {
  const url = createDownloadUrl('/uploads/asset-documents/123-sertifikat.pdf', 'Sertifikat Tanah 2026.pdf');
  assert.equal(url, '/uploads/asset-documents/123-sertifikat.pdf?download=1&filename=Sertifikat+Tanah+2026.pdf');
});

test('createDownloadUrl preserves blob and external URLs as-is', () => {
  assert.equal(createDownloadUrl('blob:http://localhost:3000/abc-123', 'foto.jpg'), 'blob:http://localhost:3000/abc-123');
  assert.equal(createDownloadUrl('https://cdn.example.com/a.png', 'foto.png'), 'https://cdn.example.com/a.png');
  assert.equal(createDownloadUrl(null, 'foto.png'), '');
});

test('sanitizeDownloadFilename strips unsafe path and header injection characters and preserves extension', () => {
  assert.equal(
    sanitizeDownloadFilename('../secret/\r\n"evil";name', '1234-uuid-doc.pdf'),
    'secret evil name.pdf'
  );
  assert.equal(
    sanitizeDownloadFilename('Sertifikat Gedung A.PDF', '1234-uuid-doc.pdf'),
    'Sertifikat Gedung A.PDF'
  );
  assert.equal(
    sanitizeDownloadFilename('   ', 'fallback-image.jpg'),
    'fallback-image.jpg'
  );
});
