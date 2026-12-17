import Link from 'next/link';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { getAssetKibDetailFromDb, getPrinterProfileFromDb, recordActivityLog } from '@/lib/server/local-repository';
import { decryptKibAssetId } from '@/lib/server/kib-token';
import { getSessionUser } from '@/lib/server/session';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import { KibPrintSheet } from '@/components/assets/kib-print-sheet';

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

export default async function AssetKibPrintPage({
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
          <p className="mt-2 text-sm text-slate-300">Silakan login terlebih dahulu untuk mencetak Kartu Identitas Barang (KIB).</p>
          <Link className="mt-4 inline-flex rounded-full bg-sky-500 px-5 py-3 text-sm font-black text-white" href="/">
            Login
          </Link>
        </div>
      </main>
    );
  }

  const resolvedParams = await params;
  const assetId = decryptKibAssetId(resolvedParams.token);
  if (!assetId) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm max-w-md">
          <h1 className="text-xl font-black text-rose-700">Tautan KIB tidak valid</h1>
          <p className="mt-2 text-xs text-slate-500">
            URL KIB harus menggunakan token terenkripsi yang valid. Silakan buka kembali melalui tombol <strong>Cetak KIB</strong> pada menu Lihat Detail Aset.
          </p>
          <Link className="mt-4 inline-flex rounded-full bg-[#165DFF] px-5 py-2.5 text-xs font-bold text-white" href="/">
            Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const asset = await getAssetKibDetailFromDb(assetId);
  if (!asset) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-black">Data Aset tidak ditemukan</h1>
          <p className="mt-1 text-xs text-slate-500">Data aset untuk KIB ini tidak tersedia atau telah dihapus.</p>
          <Link className="mt-4 inline-flex rounded-full bg-[#165DFF] px-5 py-2.5 text-xs font-bold text-white" href="/">
            Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  if (user.role === 'Operator Kampus') {
    if (!user.kode_satker || !sameSatker(asset.kode_satker, user.kode_satker)) {
      return (
        <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
          <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-black text-rose-700">Akses Ditolak</h1>
            <p className="mt-1 text-xs text-slate-500">Anda hanya dapat mencetak KIB untuk aset milik Satker Anda.</p>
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

  const headerCode = asset.kode_barang
    ? `${asset.kode_barang}${asset.nup ? `.${asset.nup}` : ''}`
    : asset.asset_code;

  const qrContent = [
    'SMART-DIKTI KIB',
    `KODE: ${headerCode}`,
    `NAMA: ${asset.nama_barang || asset.asset_name}`,
    `UAKPB: ${asset.kode_satker || '-'} - ${asset.nama_satker || asset.campus_name || '-'}`,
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
    entityId: asset.id,
    description: `Mencetak KIB Aset "${asset.nama_barang || asset.asset_name}" (${headerCode})`,
    metadata: {
      scope: 'asset',
      asset_id: asset.id,
      kode_barang: asset.kode_barang ?? null,
      nup: asset.nup ?? null,
      kode_satker: asset.kode_satker ?? null,
    },
    headers: reqHeaders,
  });

  return (
    <KibPrintSheet
      asset={asset}
      printedDate={printedDate}
      printerName={printerName}
      printerNip={printerNip}
      qrDataUrl={qrDataUrl}
    />
  );
}
