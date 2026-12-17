import Link from 'next/link';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { getBmnItemByIdFromDb, getPrinterProfileFromDb, recordActivityLog } from '@/lib/server/local-repository';
import { decryptKibBmnToken } from '@/lib/server/kib-token';
import { getSessionUser } from '@/lib/server/session';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import { BmnKibPrintSheet } from '@/components/bmn/bmn-kib-print-sheet';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function sameSatker(left: string | null | undefined, right: string | null | undefined) {
  if (!left || !right) return false;
  return left === right || extract6DigitKodeSatker(left) === extract6DigitKodeSatker(right);
}

function formatPrintedDateWib(date: Date): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return formatter.format(date).replace(/\//g, '-');
}

export default async function BmnKibPrintPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 p-6 text-white">
        <div className="rounded-3xl bg-white/10 p-8 text-center">
          <h1 className="text-2xl font-black">Session tidak aktif</h1>
          <p className="mt-2 text-sm text-slate-300">
            Silakan login terlebih dahulu untuk mencetak Kartu Identitas Barang (KIB).
          </p>
          <Link className="mt-4 inline-flex rounded-full bg-sky-500 px-5 py-3 text-sm font-black text-white" href="/">
            Login
          </Link>
        </div>
      </main>
    );
  }

  const resolvedParams = await params;
  const decoded = decryptKibBmnToken(resolvedParams.token);
  if (!decoded) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm max-w-md">
          <h1 className="text-xl font-black text-rose-700">Tautan KIB BMN tidak valid</h1>
          <p className="mt-2 text-xs text-slate-500">
            URL KIB harus menggunakan token terenkripsi yang valid. Silakan buka kembali melalui tombol{' '}
            <strong>Cetak KIB</strong> pada detail barang BMN.
          </p>
          <Link className="mt-4 inline-flex rounded-full bg-[#165DFF] px-5 py-2.5 text-xs font-bold text-white" href="/">
            Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const item = await getBmnItemByIdFromDb(decoded.category, decoded.id);
  if (!item) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-black">Data Barang BMN tidak ditemukan</h1>
          <p className="mt-1 text-xs text-slate-500">Data barang untuk KIB ini tidak tersedia atau telah dihapus.</p>
          <Link className="mt-4 inline-flex rounded-full bg-[#165DFF] px-5 py-2.5 text-xs font-bold text-white" href="/">
            Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  if (user.role === 'Operator Kampus') {
    const allowedByCode = user.kode_satker && sameSatker(item.kode_satker, user.kode_satker);
    const allowedByName =
      user.university_name &&
      item.nama_satker &&
      item.nama_satker.toLowerCase() === user.university_name.toLowerCase();
    if (!allowedByCode && !allowedByName) {
      return (
        <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
          <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-black text-rose-700">Akses Ditolak</h1>
            <p className="mt-1 text-xs text-slate-500">Anda hanya dapat mencetak KIB untuk barang BMN milik Satker Anda.</p>
            <Link className="mt-4 inline-flex rounded-full bg-[#165DFF] px-5 py-2.5 text-xs font-bold text-white" href="/">
              Kembali ke Dashboard
            </Link>
          </div>
        </main>
      );
    }
  }

  const profile = await getPrinterProfileFromDb(user.id);
  const printerName = profile.full_name || user.full_name || user.email || '-';
  const printerNip = profile.nip?.trim() || '-';
  const printedDate = formatPrintedDateWib(new Date());

  const headerCode = item.kode_barang
    ? `${item.kode_barang}${item.nup ? `.${item.nup}` : ''}`
    : `BMN-${item.id}`;

  const qrContent = [
    'SMART-DIKTI KIB BMN',
    `KATEGORI: ${decoded.category.toUpperCase()}`,
    `KODE: ${headerCode}`,
    `NAMA: ${item.nama_barang}`,
    `UAKPB: ${item.kode_satker || '-'} - ${item.nama_satker || '-'}`,
    `CETAK: ${printedDate}`,
  ].join('\n');

  const qrDataUrl = await QRCode.toDataURL(qrContent, {
    width: 240,
    margin: 1,
    color: { dark: '#000000', light: '#ffffff' },
  });

  const reqHeaders = await headers();
  await recordActivityLog({
    actor: user,
    action: 'PRINT_KIB',
    module: 'KIB',
    entityId: `${decoded.category}:${item.id}`,
    description: `Mencetak KIB BMN (${decoded.category}) "${item.nama_barang}" (${headerCode})`,
    metadata: {
      scope: 'bmn',
      category: decoded.category,
      bmn_id: item.id,
      kode_barang: item.kode_barang ?? null,
      nup: item.nup ?? null,
      kode_satker: item.kode_satker ?? null,
    },
    headers: reqHeaders,
  });

  return (
    <BmnKibPrintSheet
      item={item}
      category={decoded.category}
      printedDate={printedDate}
      printerName={printerName}
      printerNip={printerNip}
      qrDataUrl={qrDataUrl}
    />
  );
}
