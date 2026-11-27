'use client';

import { useMemo, useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Filter,
  Handshake,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type { UserRole } from '@/lib/types';

export type SkemaKerjaSama = 'Sewa' | 'KSP' | 'BGS' | 'BSG' | 'Lainnya';

export type PtnbhWorkflowStatus =
  | 'diajukan'
  | 'perlu_revisi'
  | 'verifikasi_kemenkeu'
  | 'menunggu_bast'
  | 'verifikasi_bast'
  | 'selesai'
  | 'ditolak';

type UploadedDocMock = {
  fileName: string;
  sizeLabel: string;
  uploadedAt: string;
};

type TimelineEvent = {
  date: string;
  actor: string;
  title: string;
  note?: string;
};

type PtnbhProposalItem = {
  id: string;
  nomorUsulan: string;
  ptnbhName: string;
  judulObjek: string;
  kodeBarangNup: string;
  luasAreaM2: number;
  skema: SkemaKerjaSama;
  skemaLainnya?: string;
  namaMitra: string;
  jangkaWaktuTahun: number;
  estimasiNilaiKontribusi: string;
  status: PtnbhWorkflowStatus;
  createdAt: string;
  docProposal: UploadedDocMock;
  docDataBmn: UploadedDocMock;
  docMitra: UploadedDocMock;
  nomorPengantarKemenkeu?: string;
  nomorPersetujuanKemenkeu?: string;
  tanggalPersetujuanKemenkeu?: string;
  docPersetujuanKemenkeu?: UploadedDocMock;
  docBast?: UploadedDocMock;
  fotoDokumentasi?: { name: string; caption: string; accent: string }[];
  catatanRevisi?: string;
  alasanPenolakan?: string;
  timeline: TimelineEvent[];
};

const SKEMA_OPTIONS: SkemaKerjaSama[] = ['Sewa', 'KSP', 'BGS', 'BSG', 'Lainnya'];

const WORKFLOW_STEPS = [
  { step: 1, title: 'Usulan PTNBH', desc: 'Proposal, Data BMN & Mitra' },
  { step: 2, title: 'Verifikasi Kementerian', desc: 'Cek berkas & kelengkapan' },
  { step: 3, title: 'Persetujuan Kemenkeu', desc: 'Unggah Surat Persetujuan' },
  { step: 4, title: 'BAST & Foto PTNBH', desc: 'Unggah BAST & dokumentasi' },
  { step: 5, title: 'Konfirmasi Akhir', desc: 'Disetujui Admin → Selesai' },
];

const STATUS_META: Record<
  PtnbhWorkflowStatus,
  { label: string; badgeClass: string; stepIndex: number }
> = {
  diajukan: {
    label: 'Menunggu Verifikasi Kementerian',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    stepIndex: 2,
  },
  perlu_revisi: {
    label: 'Perlu Revisi PTNBH',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    stepIndex: 1,
  },
  verifikasi_kemenkeu: {
    label: 'Proses Verifikasi Kemenkeu',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    stepIndex: 3,
  },
  menunggu_bast: {
    label: 'Disetujui Kemenkeu — Menunggu BAST & Foto',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    stepIndex: 4,
  },
  verifikasi_bast: {
    label: 'Menunggu Konfirmasi Akhir Admin',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    stepIndex: 5,
  },
  selesai: {
    label: 'Selesai',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    stepIndex: 5,
  },
  ditolak: {
    label: 'Ditolak',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    stepIndex: 2,
  },
};

const INITIAL_MOCK_PROPOSALS: PtnbhProposalItem[] = [
  {
    id: 'PTNBH-001',
    nomorUsulan: 'USL-PTNBH/2026/001',
    ptnbhName: 'Universitas Indonesia',
    judulObjek: 'Lahan Komersial Area Parkir & Kantin Fakultas Teknik',
    kodeBarangNup: '2010104002 / NUP 14',
    luasAreaM2: 1850,
    skema: 'Sewa',
    namaMitra: 'PT Nusantara Retail Mandiri',
    jangkaWaktuTahun: 5,
    estimasiNilaiKontribusi: 'Rp 1.450.000.000 / tahun',
    status: 'diajukan',
    createdAt: '25 Nov 2026',
    docProposal: { fileName: 'Proposal_Sewa_Kantin_FTUI_2026.pdf', sizeLabel: '2,4 MB', uploadedAt: '25 Nov 2026' },
    docDataBmn: { fileName: 'Data_BMN_SHP_Depok_NUP14.xlsx', sizeLabel: '640 KB', uploadedAt: '25 Nov 2026' },
    docMitra: { fileName: 'Profil_Legalitas_PT_Nusantara_Retail.pdf', sizeLabel: '1,8 MB', uploadedAt: '25 Nov 2026' },
    timeline: [
      {
        date: '25 Nov 2026, 09:15',
        actor: 'Operator Kampus (UI)',
        title: 'Mengajukan Usulan Baru + 3 Dokumen Wajib',
        note: 'Proposal, Data BMN, dan Profil Mitra telah lengkap diunggah.',
      },
    ],
  },
  {
    id: 'PTNBH-002',
    nomorUsulan: 'USL-PTNBH/2026/002',
    ptnbhName: 'Institut Teknologi Bandung',
    judulObjek: 'Gedung Science Techno Park & Ruang Co-Working Inovasi',
    kodeBarangNup: '4010101001 / NUP 08',
    luasAreaM2: 3200,
    skema: 'KSP',
    namaMitra: 'Konsorsium PT Inovasi Teknologi Nusantara',
    jangkaWaktuTahun: 15,
    estimasiNilaiKontribusi: 'Rp 3.200.000.000 / tahun',
    status: 'verifikasi_kemenkeu',
    createdAt: '18 Nov 2026',
    docProposal: { fileName: 'Proposal_KSP_STP_ITB.pdf', sizeLabel: '4,1 MB', uploadedAt: '18 Nov 2026' },
    docDataBmn: { fileName: 'Daftar_BMN_STP_Ganesha.pdf', sizeLabel: '1,2 MB', uploadedAt: '18 Nov 2026' },
    docMitra: { fileName: 'Akta_NIB_Konsorsium_ITN.pdf', sizeLabel: '2,9 MB', uploadedAt: '18 Nov 2026' },
    nomorPengantarKemenkeu: 'B-412/DST/A2/LK.05/2026',
    timeline: [
      {
        date: '18 Nov 2026, 14:10',
        actor: 'Operator Kampus (ITB)',
        title: 'Mengajukan Usulan Baru + 3 Dokumen Wajib',
      },
      {
        date: '21 Nov 2026, 11:30',
        actor: 'Admin Kementerian (Biro Keu & BMN)',
        title: 'Lolos Verifikasi Kementerian → Diteruskan ke Kemenkeu',
        note: 'Surat Pengantar: B-412/DST/A2/LK.05/2026',
      },
    ],
  },
  {
    id: 'PTNBH-003',
    nomorUsulan: 'USL-PTNBH/2026/003',
    ptnbhName: 'Universitas Gadjah Mada',
    judulObjek: 'Pembangunan Gedung Asrama Internasional & Fasilitas Penunjang',
    kodeBarangNup: '2010104002 / NUP 04',
    luasAreaM2: 5400,
    skema: 'BGS',
    namaMitra: 'PT Karya Graha Pendidikan Sejahtera',
    jangkaWaktuTahun: 25,
    estimasiNilaiKontribusi: 'Rp 4.800.000.000 / tahun',
    status: 'menunggu_bast',
    createdAt: '05 Nov 2026',
    docProposal: { fileName: 'Proposal_BGS_Asrama_UGM.pdf', sizeLabel: '5,2 MB', uploadedAt: '05 Nov 2026' },
    docDataBmn: { fileName: 'Data_BMN_Tanah_Caturtunggal_NUP04.xlsx', sizeLabel: '920 KB', uploadedAt: '05 Nov 2026' },
    docMitra: { fileName: 'Dokumen_Legalitas_PT_Karya_Graha.pdf', sizeLabel: '3,1 MB', uploadedAt: '05 Nov 2026' },
    nomorPengantarKemenkeu: 'B-378/DST/A2/LK.05/2026',
    nomorPersetujuanKemenkeu: 'S-109/MK.6/KN.4/2026',
    tanggalPersetujuanKemenkeu: '22 Nov 2026',
    docPersetujuanKemenkeu: {
      fileName: 'Surat_Persetujuan_Kemenkeu_S-109_UGM.pdf',
      sizeLabel: '1,1 MB',
      uploadedAt: '23 Nov 2026',
    },
    timeline: [
      {
        date: '05 Nov 2026, 10:00',
        actor: 'Operator Kampus (UGM)',
        title: 'Mengajukan Usulan Baru + 3 Dokumen Wajib',
      },
      {
        date: '09 Nov 2026, 16:20',
        actor: 'Admin Kementerian (Biro Keu & BMN)',
        title: 'Lolos Verifikasi Kementerian → Diteruskan ke Kemenkeu',
      },
      {
        date: '23 Nov 2026, 09:45',
        actor: 'Admin Kementerian (Biro Keu & BMN)',
        title: 'Surat Persetujuan Kemenkeu Diunggah (S-109/MK.6/KN.4/2026)',
        note: 'Menunggu PTNBH mengunggah dokumen BAST & foto-foto lokasi.',
      },
    ],
  },
  {
    id: 'PTNBH-004',
    nomorUsulan: 'USL-PTNBH/2026/004',
    ptnbhName: 'Universitas Airlangga',
    judulObjek: 'Ruang Klinik Diagnostik Terpadu Kampus C',
    kodeBarangNup: '4010105003 / NUP 02',
    luasAreaM2: 1120,
    skema: 'BSG',
    namaMitra: 'PT Medika Diagnostik Utama',
    jangkaWaktuTahun: 20,
    estimasiNilaiKontribusi: 'Rp 2.150.000.000 / tahun',
    status: 'verifikasi_bast',
    createdAt: '28 Okt 2026',
    docProposal: { fileName: 'Proposal_BSG_Klinik_UNAIR.pdf', sizeLabel: '3,4 MB', uploadedAt: '28 Okt 2026' },
    docDataBmn: { fileName: 'Data_BMN_KampusC_NUP02.pdf', sizeLabel: '810 KB', uploadedAt: '28 Okt 2026' },
    docMitra: { fileName: 'Legalitas_PT_Medika_Diagnostik.pdf', sizeLabel: '2,2 MB', uploadedAt: '28 Okt 2026' },
    nomorPengantarKemenkeu: 'B-315/DST/A2/LK.05/2026',
    nomorPersetujuanKemenkeu: 'S-088/MK.6/KN.4/2026',
    tanggalPersetujuanKemenkeu: '14 Nov 2026',
    docPersetujuanKemenkeu: {
      fileName: 'Surat_Persetujuan_Kemenkeu_S-088_UNAIR.pdf',
      sizeLabel: '980 KB',
      uploadedAt: '15 Nov 2026',
    },
    docBast: {
      fileName: 'BAST_Serah_Terima_Objek_UNAIR_2026.pdf',
      sizeLabel: '1,6 MB',
      uploadedAt: '26 Nov 2026',
    },
    fotoDokumentasi: [
      { name: 'tampak_depan_gedung.jpg', caption: 'Tampak depan lokasi objek kerja sama', accent: 'from-sky-100 to-blue-50 text-sky-700' },
      { name: 'penandatanganan_bast.jpg', caption: 'Serah terima & penandatanganan BAST', accent: 'from-emerald-100 to-teal-50 text-emerald-700' },
      { name: 'interior_ruang_operasional.jpg', caption: 'Kondisi ruang operasional siap pakai', accent: 'from-indigo-100 to-violet-50 text-indigo-700' },
    ],
    timeline: [
      { date: '28 Okt 2026, 08:40', actor: 'Operator Kampus (UNAIR)', title: 'Mengajukan Usulan Baru + 3 Dokumen Wajib' },
      { date: '02 Nov 2026, 13:15', actor: 'Admin Kementerian', title: 'Lolos Verifikasi Kementerian → Diteruskan ke Kemenkeu' },
      { date: '15 Nov 2026, 10:20', actor: 'Admin Kementerian', title: 'Unggah Surat Persetujuan Kemenkeu (S-088/MK.6/KN.4/2026)' },
      { date: '26 Nov 2026, 15:05', actor: 'Operator Kampus (UNAIR)', title: 'Mengunggah BAST & 3 Foto Dokumentasi', note: 'Menunggu konfirmasi akhir Admin Kementerian.' },
    ],
  },
  {
    id: 'PTNBH-005',
    nomorUsulan: 'USL-PTNBH/2026/005',
    ptnbhName: 'Institut Pertanian Bogor',
    judulObjek: 'Lahan Agrowisata & Pusat Edukasi Pangan Dramaga',
    kodeBarangNup: '2010101003 / NUP 07',
    luasAreaM2: 7500,
    skema: 'Lainnya',
    skemaLainnya: 'Kerja Sama Penyediaan Infrastruktur (KSPI)',
    namaMitra: 'PT Agro Sinergi Indonesia',
    jangkaWaktuTahun: 10,
    estimasiNilaiKontribusi: 'Rp 1.900.000.000 / tahun',
    status: 'selesai',
    createdAt: '12 Okt 2026',
    docProposal: { fileName: 'Proposal_KSPI_Agrowisata_IPB.pdf', sizeLabel: '4,8 MB', uploadedAt: '12 Okt 2026' },
    docDataBmn: { fileName: 'Data_BMN_Dramaga_NUP07.xlsx', sizeLabel: '740 KB', uploadedAt: '12 Okt 2026' },
    docMitra: { fileName: 'Profil_PT_Agro_Sinergi.pdf', sizeLabel: '1,9 MB', uploadedAt: '12 Okt 2026' },
    nomorPengantarKemenkeu: 'B-290/DST/A2/LK.05/2026',
    nomorPersetujuanKemenkeu: 'S-071/MK.6/KN.4/2026',
    tanggalPersetujuanKemenkeu: '04 Nov 2026',
    docPersetujuanKemenkeu: {
      fileName: 'Surat_Persetujuan_Kemenkeu_S-071_IPB.pdf',
      sizeLabel: '1,0 MB',
      uploadedAt: '05 Nov 2026',
    },
    docBast: {
      fileName: 'BAST_Final_IPB_AgroSinergi.pdf',
      sizeLabel: '2,1 MB',
      uploadedAt: '16 Nov 2026',
    },
    fotoDokumentasi: [
      { name: 'gerbang_agrowisata.jpg', caption: 'Area gerbang utama Agrowisata IPB', accent: 'from-emerald-100 to-green-50 text-emerald-700' },
      { name: 'lahan_edukasi.jpg', caption: 'Fasilitas lahan edukasi terpasang plang BMN', accent: 'from-amber-100 to-yellow-50 text-amber-700' },
    ],
    timeline: [
      { date: '12 Okt 2026, 09:30', actor: 'Operator Kampus (IPB)', title: 'Mengajukan Usulan Baru + 3 Dokumen Wajib' },
      { date: '16 Okt 2026, 14:00', actor: 'Admin Kementerian', title: 'Lolos Verifikasi Kementerian → Diteruskan ke Kemenkeu' },
      { date: '05 Nov 2026, 11:10', actor: 'Admin Kementerian', title: 'Unggah Surat Persetujuan Kemenkeu (S-071/MK.6/KN.4/2026)' },
      { date: '16 Nov 2026, 16:40', actor: 'Operator Kampus (IPB)', title: 'Mengunggah BAST & 2 Foto Dokumentasi' },
      { date: '19 Nov 2026, 10:00', actor: 'Admin Kementerian', title: 'Konfirmasi Akhir Disetujui — Status Selesai', note: 'Seluruh dokumen lengkap dan sah.' },
    ],
  },
  {
    id: 'PTNBH-006',
    nomorUsulan: 'USL-PTNBH/2026/006',
    ptnbhName: 'Universitas Diponegoro',
    judulObjek: 'Ruang Ritel & Layanan Perbankan Gedung Serbaguna Tembalang',
    kodeBarangNup: '4010101001 / NUP 19',
    luasAreaM2: 420,
    skema: 'Sewa',
    namaMitra: 'PT Bank Mitra Pendidikan Tbk',
    jangkaWaktuTahun: 3,
    estimasiNilaiKontribusi: 'Rp 580.000.000 / tahun',
    status: 'perlu_revisi',
    createdAt: '20 Nov 2026',
    docProposal: { fileName: 'Proposal_Sewa_Bank_UNDIP.pdf', sizeLabel: '1,9 MB', uploadedAt: '20 Nov 2026' },
    docDataBmn: { fileName: 'Data_BMN_Tembalang_NUP19.pdf', sizeLabel: '510 KB', uploadedAt: '20 Nov 2026' },
    docMitra: { fileName: 'Profil_Bank_Mitra.pdf', sizeLabel: '1,4 MB', uploadedAt: '20 Nov 2026' },
    catatanRevisi: 'Lampiran Data BMN belum mencantumkan nilai buku terbaru & foto denah ruangan yang diusulkan.',
    timeline: [
      { date: '20 Nov 2026, 11:20', actor: 'Operator Kampus (UNDIP)', title: 'Mengajukan Usulan Baru + 3 Dokumen Wajib' },
      {
        date: '24 Nov 2026, 15:10',
        actor: 'Admin Kementerian',
        title: 'Dikembalikan untuk Revisi',
        note: 'Lampiran Data BMN belum mencantumkan nilai buku terbaru & foto denah ruangan yang diusulkan.',
      },
    ],
  },
];

type PtnbhProposalDesignProps = {
  currentRole: UserRole;
  universityName?: string | null;
};

export function PtnbhProposalDesign({
  currentRole,
  universityName,
}: PtnbhProposalDesignProps) {
  const [proposals, setProposals] = useState<PtnbhProposalItem[]>(INITIAL_MOCK_PROPOSALS);
  const [previewActor, setPreviewActor] = useState<'admin' | 'ptnbh'>(
    currentRole === 'Operator Kampus' ? 'ptnbh' : 'admin'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | PtnbhWorkflowStatus>('semua');
  const [skemaFilter, setSkemaFilter] = useState<'semua' | SkemaKerjaSama>('semua');

  // Create Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formPtnbh, setFormPtnbh] = useState(universityName || 'Universitas Indonesia');
  const [formJudul, setFormJudul] = useState('');
  const [formKodeNup, setFormKodeNup] = useState('');
  const [formLuas, setFormLuas] = useState('');
  const [formSkema, setFormSkema] = useState<SkemaKerjaSama>('Sewa');
  const [formSkemaLainnya, setFormSkemaLainnya] = useState('');
  const [formMitra, setFormMitra] = useState('');
  const [formJangkaWaktu, setFormJangkaWaktu] = useState('5');
  const [formEstimasi, setFormEstimasi] = useState('');
  const [fileProposal, setFileProposal] = useState('');
  const [fileDataBmn, setFileDataBmn] = useState('');
  const [fileMitra, setFileMitra] = useState('');

  // Detail & Workflow Action Modal state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [pengantarNo, setPengantarNo] = useState('');
  const [persetujuanNo, setPersetujuanNo] = useState('');
  const [persetujuanTgl, setPersetujuanTgl] = useState('2026-11-27');
  const [persetujuanFile, setPersetujuanFile] = useState('');
  const [bastFile, setBastFile] = useState('');
  const [fotoFiles, setFotoFiles] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const selectedProposal = useMemo(
    () => proposals.find((p) => p.id === selectedId) || null,
    [proposals, selectedId]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const filteredProposals = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return proposals.filter((item) => {
      if (statusFilter !== 'semua' && item.status !== statusFilter) return false;
      if (skemaFilter !== 'semua' && item.skema !== skemaFilter) return false;
      if (!q) return true;
      return (
        item.ptnbhName.toLowerCase().includes(q) ||
        item.judulObjek.toLowerCase().includes(q) ||
        item.namaMitra.toLowerCase().includes(q) ||
        item.nomorUsulan.toLowerCase().includes(q) ||
        item.skema.toLowerCase().includes(q)
      );
    });
  }, [proposals, searchTerm, statusFilter, skemaFilter]);

  const kpiCounts = useMemo(() => {
    return {
      total: proposals.length,
      prosesVerifikasi: proposals.filter((p) =>
        ['diajukan', 'perlu_revisi', 'verifikasi_kemenkeu'].includes(p.status)
      ).length,
      menungguBast: proposals.filter((p) =>
        ['menunggu_bast', 'verifikasi_bast'].includes(p.status)
      ).length,
      selesai: proposals.filter((p) => p.status === 'selesai').length,
    };
  }, [proposals]);

  const canSubmitNew =
    formPtnbh.trim() &&
    formJudul.trim() &&
    formMitra.trim() &&
    (formSkema !== 'Lainnya' || formSkemaLainnya.trim()) &&
    fileProposal &&
    fileDataBmn &&
    fileMitra;

  const handleCreateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitNew) return;
    const nextNum = String(proposals.length + 1).padStart(3, '0');
    const nowLabel = '27 Nov 2026';
    const newItem: PtnbhProposalItem = {
      id: `PTNBH-${nextNum}`,
      nomorUsulan: `USL-PTNBH/2026/${nextNum}`,
      ptnbhName: formPtnbh.trim(),
      judulObjek: formJudul.trim(),
      kodeBarangNup: formKodeNup.trim() || '2010104002 / NUP 01',
      luasAreaM2: Number(formLuas) || 500,
      skema: formSkema,
      skemaLainnya: formSkema === 'Lainnya' ? formSkemaLainnya.trim() : undefined,
      namaMitra: formMitra.trim(),
      jangkaWaktuTahun: Number(formJangkaWaktu) || 5,
      estimasiNilaiKontribusi: formEstimasi.trim() || 'Sesuai penilaian KPKNL',
      status: 'diajukan',
      createdAt: nowLabel,
      docProposal: { fileName: fileProposal, sizeLabel: '2,1 MB', uploadedAt: nowLabel },
      docDataBmn: { fileName: fileDataBmn, sizeLabel: '780 KB', uploadedAt: nowLabel },
      docMitra: { fileName: fileMitra, sizeLabel: '1,5 MB', uploadedAt: nowLabel },
      timeline: [
        {
          date: `${nowLabel}, 09:55`,
          actor: `Operator Kampus (${formPtnbh.trim()})`,
          title: 'Mengajukan Usulan Baru + 3 Dokumen Wajib',
          note: 'Proposal, Data BMN, dan Dokumen Mitra lengkap.',
        },
      ],
    };

    setProposals((prev) => [newItem, ...prev]);
    setIsCreateOpen(false);
    setFormJudul('');
    setFormKodeNup('');
    setFormLuas('');
    setFormMitra('');
    setFormEstimasi('');
    setFormSkemaLainnya('');
    setFileProposal('');
    setFileDataBmn('');
    setFileMitra('');
    showToast(`Usulan ${newItem.nomorUsulan} berhasil dibuat (Simulasi Desain).`);
  };

  const updateProposal = (
    id: string,
    updater: (curr: PtnbhProposalItem) => PtnbhProposalItem,
    message: string
  ) => {
    setProposals((prev) => prev.map((item) => (item.id === id ? updater(item) : item)));
    setActionNote('');
    setPengantarNo('');
    setPersetujuanNo('');
    setPersetujuanFile('');
    setBastFile('');
    setFotoFiles([]);
    showToast(message);
  };

  return (
    <section className="mt-6 flex flex-col gap-6" id="ptnbh-kerjasama">
      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Header & Preview Mode Switcher */}
      <div className="rounded-card border border-border bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#165DFF]/10 text-[#165DFF] ring-1 ring-[#165DFF]/20">
              <Handshake className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  Pemanfaatan PTNBH
                </h2>
                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                  Mode Desain UI (Data Simulasi)
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-secondary">
                Alur terpadu pengajuan PTNBH (Proposal, Data BMN, Mitra), verifikasi Kementerian & Kemenkeu, unggah Surat Persetujuan, hingga BAST & Foto Dokumentasi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Role Preview Switcher */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
              <button
                type="button"
                onClick={() => setPreviewActor('ptnbh')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 font-bold transition ${
                  previewActor === 'ptnbh'
                    ? 'bg-[#165DFF] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tampilan PTNBH
              </button>
              <button
                type="button"
                onClick={() => setPreviewActor('admin')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 font-bold transition ${
                  previewActor === 'admin'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tampilan Admin Kementerian
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-button bg-[#165DFF] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-[#165DFF]/20 transition hover:bg-blue-700 active:scale-95"
            >
              <Plus className="h-4 w-4" />
              Ajukan Usulan PTNBH
            </button>
          </div>
        </div>

        {/* 5-Stage Process Overview Stepper */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-5">
          {WORKFLOW_STEPS.map((s) => (
            <div
              key={s.step}
              className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#165DFF] text-[11px] font-extrabold text-white">
                {s.step}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 leading-tight">{s.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-card border border-border bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Usulan PTNBH</span>
            <Building2 className="h-5 w-5 text-[#165DFF]" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">{kpiCounts.total}</p>
          <p className="mt-1 text-[11px] font-medium text-slate-500">Seluruh skema Sewa, KSP, BGS, BSG & Lainnya</p>
        </div>

        <div className="rounded-card border border-sky-200/80 bg-sky-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700">Verifikasi Kementerian / Kemenkeu</span>
            <Clock className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-sky-900">{kpiCounts.prosesVerifikasi}</p>
          <p className="mt-1 text-[11px] font-medium text-sky-700/80">Menunggu pemeriksaan berkas & persetujuan</p>
        </div>

        <div className="rounded-card border border-violet-200/80 bg-violet-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-700">Tahap BAST & Dokumentasi</span>
            <Camera className="h-5 w-5 text-violet-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-violet-900">{kpiCounts.menungguBast}</p>
          <p className="mt-1 text-[11px] font-medium text-violet-700/80">Menunggu unggah BAST/Foto & konfirmasi akhir</p>
        </div>

        <div className="rounded-card border border-emerald-200/80 bg-emerald-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Selesai / Disetujui Akhir</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-900">{kpiCounts.selesai}</p>
          <p className="mt-1 text-[11px] font-medium text-emerald-700/80">BAST & Foto terkonfirmasi oleh Admin Kementerian</p>
        </div>
      </div>

      {/* Filters & Proposal Table */}
      <div className="rounded-card border border-border bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari PTNBH, nomor usulan, objek BMN, atau mitra..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-xs font-medium text-slate-900 outline-none transition focus:border-[#165DFF] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Filter className="h-4 w-4" />
            </div>
            <select
              value={skemaFilter}
              onChange={(e) => setSkemaFilter(e.target.value as 'semua' | SkemaKerjaSama)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#165DFF] focus:bg-white"
            >
              <option value="semua">Semua Skema Kerja Sama</option>
              {SKEMA_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'semua' | PtnbhWorkflowStatus)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#165DFF] focus:bg-white"
            >
              <option value="semua">Semua Status Alur</option>
              <option value="diajukan">1. Menunggu Verifikasi Kementerian</option>
              <option value="perlu_revisi">Perlu Revisi PTNBH</option>
              <option value="verifikasi_kemenkeu">2. Proses Verifikasi Kemenkeu</option>
              <option value="menunggu_bast">3. Menunggu BAST & Foto</option>
              <option value="verifikasi_bast">4. Menunggu Konfirmasi Akhir Admin</option>
              <option value="selesai">5. Selesai</option>
              <option value="ditolak">Ditolak</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[1040px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
              <tr>
                <th className="px-4 py-3">No. Usulan & PTNBH</th>
                <th className="px-4 py-3">Objek BMN & Mitra</th>
                <th className="px-4 py-3">Skema</th>
                <th className="px-4 py-3">Kelengkapan Berkas</th>
                <th className="px-4 py-3">Status Proses</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProposals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 font-medium">
                    Tidak ada usulan PTNBH yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredProposals.map((item) => {
                  const meta = STATUS_META[item.status];
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-bold text-[#165DFF]">{item.nomorUsulan}</div>
                        <div className="mt-0.5 font-bold text-slate-900">{item.ptnbhName}</div>
                        <div className="text-[11px] text-slate-400">Diajukan: {item.createdAt}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top max-w-xs">
                        <div className="font-bold text-slate-900 leading-snug">{item.judulObjek}</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Mitra: <span className="font-semibold text-slate-700">{item.namaMitra}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {item.kodeBarangNup} • {item.luasAreaM2.toLocaleString('id-ID')} m² • {item.jangkaWaktuTahun} Thn
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-800">
                          {item.skema}
                        </span>
                        {item.skema === 'Lainnya' && item.skemaLainnya && (
                          <div className="mt-1 max-w-[160px] text-[10px] text-slate-500 whitespace-normal">
                            {item.skemaLainnya}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-wrap gap-1">
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <FileText className="h-3 w-3" /> Proposal
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <FileSpreadsheet className="h-3 w-3" /> Data BMN
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <Building2 className="h-3 w-3" /> Mitra
                          </span>
                          {item.docPersetujuanKemenkeu && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                              <ShieldCheck className="h-3 w-3" /> Persetujuan Kemenkeu
                            </span>
                          )}
                          {item.docBast && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                              <FileCheck2 className="h-3 w-3" /> BAST & Foto ({item.fotoDokumentasi?.length || 0})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <div className="mt-1.5 flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((step) => (
                            <span
                              key={step}
                              className={`h-1.5 w-6 rounded-full ${
                                item.status === 'ditolak'
                                  ? step <= 2
                                    ? 'bg-rose-500'
                                    : 'bg-slate-200'
                                  : step <= meta.stepIndex
                                  ? item.status === 'selesai'
                                    ? 'bg-emerald-500'
                                    : 'bg-[#165DFF]'
                                  : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-[#165DFF] hover:text-[#165DFF]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail / Proses
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Formulir Pengajuan Usulan PTNBH */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setIsCreateOpen(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Ajukan Usulan Kerja Sama BMN PTNBH</h3>
                <p className="text-xs text-slate-500">Lengkapi informasi objek & 3 dokumen wajib (Proposal, Data BMN, Mitra)</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProposal} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Nama PTNBH *</label>
                  <input
                    type="text"
                    required
                    value={formPtnbh}
                    onChange={(e) => setFormPtnbh(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-[#165DFF] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Skema Kerja Sama *</label>
                  <select
                    value={formSkema}
                    onChange={(e) => setFormSkema(e.target.value as SkemaKerjaSama)}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#165DFF] focus:bg-white"
                  >
                    {SKEMA_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {formSkema === 'Lainnya' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Sebutkan Skema Kerja Sama Lainnya *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kerja Sama Penyediaan Infrastruktur (KSPI)"
                    value={formSkemaLainnya}
                    onChange={(e) => setFormSkemaLainnya(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-[#165DFF] focus:bg-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Judul / Objek BMN yang Diusulkan *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Lahan Komersial & Ruang Koperasi Kampus Utama"
                  value={formJudul}
                  onChange={(e) => setFormJudul(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-[#165DFF] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Kode Barang / NUP</label>
                  <input
                    type="text"
                    placeholder="2010104002 / NUP 12"
                    value={formKodeNup}
                    onChange={(e) => setFormKodeNup(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-[#165DFF] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Luas Objek (m²)</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="1200"
                    value={formLuas}
                    onChange={(e) => setFormLuas(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-[#165DFF] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Jangka Waktu (Tahun)</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={formJangkaWaktu}
                    onChange={(e) => setFormJangkaWaktu(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-[#165DFF] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Nama Mitra Kerja Sama *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: PT Mitra Cendekia Nusantara"
                    value={formMitra}
                    onChange={(e) => setFormMitra(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-[#165DFF] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Estimasi Nilai / Kontribusi</label>
                  <input
                    type="text"
                    placeholder="Contoh: Rp 750.000.000 / tahun"
                    value={formEstimasi}
                    onChange={(e) => setFormEstimasi(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-[#165DFF] focus:bg-white"
                  />
                </div>
              </div>

              {/* 3 Required Documents Upload Zone */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Unggah 3 Dokumen Persyaratan Wajib
                  </h4>
                  <span className="text-[11px] font-bold text-slate-500">
                    {[fileProposal, fileDataBmn, fileMitra].filter(Boolean).length}/3 Terunggah
                  </span>
                </div>

                {[
                  {
                    num: 1,
                    label: 'Dokumen Proposal (PDF)',
                    accept: '.pdf',
                    val: fileProposal,
                    setVal: setFileProposal,
                  },
                  {
                    num: 2,
                    label: 'Data BMN — Kode Barang, NUP & Sertipikat (PDF/XLSX)',
                    accept: '.pdf,.xlsx,.xls',
                    val: fileDataBmn,
                    setVal: setFileDataBmn,
                  },
                  {
                    num: 3,
                    label: 'Dokumen Mitra — Profil & Legalitas (PDF)',
                    accept: '.pdf',
                    val: fileMitra,
                    setVal: setFileMitra,
                  },
                ].map((doc) => (
                  <div
                    key={doc.num}
                    className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                      doc.val ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${
                          doc.val ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {doc.num}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{doc.label}</p>
                        <p className="text-[11px] text-slate-500">
                          {doc.val ? `Terpilih: ${doc.val}` : 'Belum ada file dipilih'}
                        </p>
                      </div>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-[#165DFF] hover:text-[#165DFF]">
                      <Upload className="h-3.5 w-3.5" />
                      Pilih File
                      <input
                        type="file"
                        accept={doc.accept}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) doc.setVal(f.name);
                        }}
                      />
                    </label>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!canSubmitNew}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#165DFF] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Kirim Usulan ke Kementerian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Detail & Panel Aksi Workflow Interaktif */}
      {selectedProposal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-[#165DFF]">{selectedProposal.nomorUsulan}</span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_META[selectedProposal.status].badgeClass}`}
                  >
                    {STATUS_META[selectedProposal.status].label}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-black text-slate-900">{selectedProposal.judulObjek}</h3>
                <p className="text-xs font-semibold text-slate-500">
                  {selectedProposal.ptnbhName} • Mitra: {selectedProposal.namaMitra} • Skema:{' '}
                  {selectedProposal.skema}
                  {selectedProposal.skemaLainnya ? ` (${selectedProposal.skemaLainnya})` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Mini Progress Stepper */}
              <div className="grid grid-cols-5 gap-2">
                {WORKFLOW_STEPS.map((s) => {
                  const currentStep = STATUS_META[selectedProposal.status].stepIndex;
                  const done =
                    selectedProposal.status === 'selesai'
                      ? true
                      : s.step < currentStep;
                  const active =
                    selectedProposal.status !== 'selesai' &&
                    selectedProposal.status !== 'ditolak' &&
                    s.step === currentStep;
                  return (
                    <div
                      key={s.step}
                      className={`rounded-xl border p-2.5 text-center ${
                        done
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : active
                          ? 'border-[#165DFF] bg-blue-50/70 text-[#165DFF]'
                          : 'border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                    >
                      <div className="text-[10px] font-black uppercase">Tahap {s.step}</div>
                      <div className="mt-0.5 text-[11px] font-bold leading-tight">{s.title}</div>
                    </div>
                  );
                })}
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-4 text-xs">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">Kode Barang / NUP</span>
                  <span className="font-bold text-slate-800">{selectedProposal.kodeBarangNup}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">Luas Objek</span>
                  <span className="font-bold text-slate-800">{selectedProposal.luasAreaM2.toLocaleString('id-ID')} m²</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">Jangka Waktu</span>
                  <span className="font-bold text-slate-800">{selectedProposal.jangkaWaktuTahun} Tahun</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">Estimasi Kontribusi</span>
                  <span className="font-bold text-slate-800">{selectedProposal.estimasiNilaiKontribusi}</span>
                </div>
              </div>

              {/* Catatan Revisi / Penolakan */}
              {selectedProposal.catatanRevisi && selectedProposal.status === 'perlu_revisi' && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <p className="font-black">Catatan Revisi dari Admin Kementerian:</p>
                  <p className="mt-1">{selectedProposal.catatanRevisi}</p>
                </div>
              )}

              {/* Berkas Terunggah */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Dokumen & Lampiran</h4>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[
                    { title: '1. Proposal', doc: selectedProposal.docProposal },
                    { title: '2. Data BMN', doc: selectedProposal.docDataBmn },
                    { title: '3. Dokumen Mitra', doc: selectedProposal.docMitra },
                  ].map((d) => (
                    <div key={d.title} className="rounded-xl border border-slate-200 bg-white p-3">
                      <span className="text-[10px] font-extrabold uppercase text-emerald-700">{d.title}</span>
                      <p className="mt-1 truncate text-xs font-bold text-slate-800" title={d.doc.fileName}>
                        {d.doc.fileName}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {d.doc.sizeLabel} • {d.doc.uploadedAt}
                      </p>
                    </div>
                  ))}
                </div>

                {selectedProposal.docPersetujuanKemenkeu && (
                  <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase text-violet-700">
                        Surat Persetujuan Kemenkeu ({selectedProposal.nomorPersetujuanKemenkeu})
                      </span>
                      <p className="text-xs font-bold text-slate-900">
                        {selectedProposal.docPersetujuanKemenkeu.fileName}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Tanggal Surat: {selectedProposal.tanggalPersetujuanKemenkeu} • Diunggah{' '}
                        {selectedProposal.docPersetujuanKemenkeu.uploadedAt}
                      </p>
                    </div>
                    <span className="rounded-lg bg-violet-600 px-3 py-1.5 text-[11px] font-bold text-white">
                      PDF Tersedia
                    </span>
                  </div>
                )}

                {selectedProposal.docBast && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase text-sky-700">
                          Dokumen BAST (PTNBH)
                        </span>
                        <p className="text-xs font-bold text-slate-900">{selectedProposal.docBast.fileName}</p>
                      </div>
                      <span className="text-[11px] font-semibold text-sky-700">
                        {selectedProposal.docBast.uploadedAt}
                      </span>
                    </div>

                    {selectedProposal.fotoDokumentasi && selectedProposal.fotoDokumentasi.length > 0 && (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {selectedProposal.fotoDokumentasi.map((foto, i) => (
                          <div
                            key={`${foto.name}-${i}`}
                            className={`rounded-xl bg-gradient-to-br p-3 border border-white/60 ${foto.accent}`}
                          >
                            <div className="flex items-center gap-1.5 text-[11px] font-bold">
                              <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{foto.name}</span>
                            </div>
                            <p className="mt-1 text-[10px] opacity-85">{foto.caption}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* PANEL AKSI DINAMIS (Sesuai Role Preview & Status Saat Ini) */}
              <div className="rounded-2xl border-2 border-[#165DFF]/20 bg-blue-50/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#165DFF]">
                    Panel Aksi ({previewActor === 'admin' ? 'Admin Kementerian' : 'PTNBH / Operator'})
                  </h4>
                  <span className="text-[10px] font-bold text-slate-500">Klik tombol untuk simulasi perpindahan tahap</span>
                </div>

                {/* TAHAP 2: Verifikasi Admin Kementerian */}
                {selectedProposal.status === 'diajukan' && previewActor === 'admin' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="No. Surat Pengantar ke Kemenkeu (jika lolos)"
                        value={pengantarNo}
                        onChange={(e) => setPengantarNo(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#165DFF]"
                      />
                      <input
                        type="text"
                        placeholder="Catatan verifikasi / alasan revisi / tolak"
                        value={actionNote}
                        onChange={(e) => setActionNote(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#165DFF]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateProposal(
                            selectedProposal.id,
                            (curr) => ({
                              ...curr,
                              status: 'verifikasi_kemenkeu',
                              nomorPengantarKemenkeu: pengantarNo || 'B-450/DST/A2/LK.05/2026',
                              timeline: [
                                ...curr.timeline,
                                {
                                  date: '27 Nov 2026, Sekarang',
                                  actor: 'Admin Kementerian',
                                  title: 'Lolos Verifikasi Kementerian → Diteruskan ke Kemenkeu',
                                  note: actionNote || `Surat Pengantar: ${pengantarNo || 'B-450/DST/A2/LK.05/2026'}`,
                                },
                              ],
                            }),
                            'Usulan diteruskan ke tahap Verifikasi Kemenkeu.'
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Lolos & Teruskan ke Kemenkeu
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateProposal(
                            selectedProposal.id,
                            (curr) => ({
                              ...curr,
                              status: 'perlu_revisi',
                              catatanRevisi: actionNote || 'Mohon lengkapi berkas pendukung Data BMN & Mitra.',
                              timeline: [
                                ...curr.timeline,
                                {
                                  date: '27 Nov 2026, Sekarang',
                                  actor: 'Admin Kementerian',
                                  title: 'Dikembalikan ke PTNBH untuk Revisi',
                                  note: actionNote || 'Mohon lengkapi berkas pendukung Data BMN & Mitra.',
                                },
                              ],
                            }),
                            'Usulan dikembalikan ke PTNBH dengan status Perlu Revisi.'
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Kembalikan Revisi
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateProposal(
                            selectedProposal.id,
                            (curr) => ({
                              ...curr,
                              status: 'ditolak',
                              alasanPenolakan: actionNote || 'Tidak memenuhi persyaratan verifikasi.',
                              timeline: [
                                ...curr.timeline,
                                {
                                  date: '27 Nov 2026, Sekarang',
                                  actor: 'Admin Kementerian',
                                  title: 'Usulan Ditolak',
                                  note: actionNote || 'Tidak memenuhi persyaratan verifikasi.',
                                },
                              ],
                            }),
                            'Usulan ditandai Ditolak.'
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Tolak
                      </button>
                    </div>
                  </div>
                )}

                {/* REVISI: PTNBH Kirim Ulang */}
                {selectedProposal.status === 'perlu_revisi' && previewActor === 'ptnbh' && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Catatan perbaikan yang sudah dilengkapi PTNBH..."
                      value={actionNote}
                      onChange={(e) => setActionNote(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#165DFF]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateProposal(
                          selectedProposal.id,
                          (curr) => ({
                            ...curr,
                            status: 'diajukan',
                            catatanRevisi: undefined,
                            timeline: [
                              ...curr.timeline,
                              {
                                date: '27 Nov 2026, Sekarang',
                                actor: `Operator Kampus (${curr.ptnbhName})`,
                                title: 'Mengirim Ulang Berkas Hasil Revisi',
                                note: actionNote || 'Dokumen telah diperbaiki sesuai catatan verifikator.',
                              },
                            ],
                          }),
                          'Berkas revisi berhasil dikirim ulang ke Kementerian.'
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#165DFF] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Kirim Ulang ke Verifikasi Kementerian
                    </button>
                  </div>
                )}

                {/* TAHAP 3: Unggah Surat Persetujuan Kemenkeu oleh Admin Kementerian */}
                {selectedProposal.status === 'verifikasi_kemenkeu' && previewActor === 'admin' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        placeholder="No. Surat Persetujuan Kemenkeu"
                        value={persetujuanNo}
                        onChange={(e) => setPersetujuanNo(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#165DFF]"
                      />
                      <input
                        type="date"
                        value={persetujuanTgl}
                        onChange={(e) => setPersetujuanTgl(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#165DFF]"
                      />
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#165DFF]">
                        <Upload className="h-3.5 w-3.5" />
                        <span className="truncate">{persetujuanFile || 'Unggah PDF Surat Persetujuan'}</span>
                        <input
                          type="file"
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setPersetujuanFile(f.name);
                          }}
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateProposal(
                          selectedProposal.id,
                          (curr) => ({
                            ...curr,
                            status: 'menunggu_bast',
                            nomorPersetujuanKemenkeu: persetujuanNo || 'S-125/MK.6/KN.4/2026',
                            tanggalPersetujuanKemenkeu: persetujuanTgl,
                            docPersetujuanKemenkeu: {
                              fileName: persetujuanFile || `Surat_Persetujuan_Kemenkeu_${curr.id}.pdf`,
                              sizeLabel: '1,2 MB',
                              uploadedAt: '27 Nov 2026',
                            },
                            timeline: [
                              ...curr.timeline,
                              {
                                date: '27 Nov 2026, Sekarang',
                                actor: 'Admin Kementerian',
                                title: `Lolos Kemenkeu & Surat Persetujuan Diunggah (${persetujuanNo || 'S-125/MK.6/KN.4/2026'})`,
                                note: 'Menunggu PTNBH mengunggah BAST & Foto-foto dokumentasi.',
                              },
                            ],
                          }),
                          'Surat Persetujuan Kemenkeu diunggah. Status kini Menunggu BAST & Foto PTNBH.'
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-700"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Simpan Surat Persetujuan Kemenkeu
                    </button>
                  </div>
                )}

                {/* TAHAP 4: PTNBH Unggah BAST & Foto-Foto */}
                {selectedProposal.status === 'menunggu_bast' && previewActor === 'ptnbh' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-[#165DFF]">
                        <FileCheck2 className="h-4 w-4 text-[#165DFF]" />
                        <span className="truncate">{bastFile || 'Unggah Dokumen BAST (PDF)'}</span>
                        <input
                          type="file"
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setBastFile(f.name);
                          }}
                        />
                      </label>
                      <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:border-[#165DFF]">
                        <Camera className="h-4 w-4 text-emerald-600" />
                        <span className="truncate">
                          {fotoFiles.length > 0
                            ? `${fotoFiles.length} Foto Dipilih`
                            : 'Unggah Foto-Foto Lokasi (Multi-Foto)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []).map((f) => f.name);
                            if (files.length > 0) setFotoFiles(files);
                          }}
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateProposal(
                          selectedProposal.id,
                          (curr) => ({
                            ...curr,
                            status: 'verifikasi_bast',
                            docBast: {
                              fileName: bastFile || `BAST_${curr.id}_2026.pdf`,
                              sizeLabel: '1,7 MB',
                              uploadedAt: '27 Nov 2026',
                            },
                            fotoDokumentasi: (fotoFiles.length > 0
                              ? fotoFiles
                              : ['foto_lokasi_1.jpg', 'foto_penandatanganan_bast.jpg']
                            ).map((name, idx) => ({
                              name,
                              caption: idx === 0 ? 'Dokumentasi lokasi objek BMN' : 'Dokumentasi pelaksanaan BAST',
                              accent:
                                idx % 2 === 0
                                  ? 'from-sky-100 to-blue-50 text-sky-700'
                                  : 'from-emerald-100 to-teal-50 text-emerald-700',
                            })),
                            timeline: [
                              ...curr.timeline,
                              {
                                date: '27 Nov 2026, Sekarang',
                                actor: `Operator Kampus (${curr.ptnbhName})`,
                                title: 'Mengunggah Dokumen BAST & Foto Dokumentasi',
                                note: 'Menunggu konfirmasi akhir dari Admin Kementerian.',
                              },
                            ],
                          }),
                          'BAST & Foto berhasil diunggah. Menunggu konfirmasi akhir Admin Kementerian.'
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#165DFF] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Kirim BAST & Foto ke Admin Kementerian
                    </button>
                  </div>
                )}

                {/* TAHAP 5: Konfirmasi Akhir oleh Admin Kementerian → Selesai */}
                {selectedProposal.status === 'verifikasi_bast' && previewActor === 'admin' && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Catatan konfirmasi akhir (opsional)..."
                      value={actionNote}
                      onChange={(e) => setActionNote(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#165DFF]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateProposal(
                            selectedProposal.id,
                            (curr) => ({
                              ...curr,
                              status: 'selesai',
                              timeline: [
                                ...curr.timeline,
                                {
                                  date: '27 Nov 2026, Sekarang',
                                  actor: 'Admin Kementerian',
                                  title: 'Konfirmasi Akhir Disetujui — Status Selesai',
                                  note: actionNote || 'Dokumen BAST dan foto dokumentasi telah sesuai.',
                                },
                              ],
                            }),
                            'Konfirmasi akhir disetujui! Status usulan kini Selesai.'
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Setujui BAST & Foto (Status Selesai)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateProposal(
                            selectedProposal.id,
                            (curr) => ({
                              ...curr,
                              status: 'menunggu_bast',
                              timeline: [
                                ...curr.timeline,
                                {
                                  date: '27 Nov 2026, Sekarang',
                                  actor: 'Admin Kementerian',
                                  title: 'Minta Perbaikan BAST / Foto',
                                  note: actionNote || 'Mohon perjelas scan BAST atau tambahkan foto lokasi.',
                                },
                              ],
                            }),
                            'Dikembalikan ke PTNBH untuk melengkapi BAST / Foto.'
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Minta Revisi BAST / Foto
                      </button>
                    </div>
                  </div>
                )}

                {/* Info saat aksi ada di sisi peran lain / sudah selesai */}
                {((selectedProposal.status === 'diajukan' && previewActor !== 'admin') ||
                  (selectedProposal.status === 'perlu_revisi' && previewActor !== 'ptnbh') ||
                  (selectedProposal.status === 'verifikasi_kemenkeu' && previewActor !== 'admin') ||
                  (selectedProposal.status === 'menunggu_bast' && previewActor !== 'ptnbh') ||
                  (selectedProposal.status === 'verifikasi_bast' && previewActor !== 'admin')) && (
                  <p className="text-xs font-medium text-slate-600">
                    Tahap ini memerlukan tindakan dari{' '}
                    <span className="font-bold text-slate-900">
                      {['perlu_revisi', 'menunggu_bast'].includes(selectedProposal.status)
                        ? 'PTNBH (Operator)'
                        : 'Admin Kementerian'}
                    </span>
                    . Gunakan tombol switcher peran di kanan atas halaman untuk menguji aksi tahap ini.
                  </p>
                )}

                {selectedProposal.status === 'selesai' && (
                  <p className="text-xs font-bold text-emerald-700">
                    Seluruh rangkaian proses telah selesai dan terkonfirmasi oleh Admin Kementerian.
                  </p>
                )}
              </div>

              {/* Timeline Audit Trail */}
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Riwayat Proses (Audit Trail)
                </h4>
                <ol className="space-y-2 border-l-2 border-slate-200 pl-4">
                  {selectedProposal.timeline.map((ev, idx) => (
                    <li key={idx} className="relative text-xs">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-[#165DFF] ring-4 ring-white" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{ev.title}</span>
                        <span className="text-[10px] font-semibold text-slate-400">{ev.date}</span>
                      </div>
                      <p className="text-[11px] font-semibold text-slate-500">{ev.actor}</p>
                      {ev.note && <p className="mt-0.5 text-[11px] text-slate-600">{ev.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
