'use client';

import { useEffect, useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  Building2,
  CheckCircle2,
  CircleAlert,
  FileSpreadsheet,
  FileText,
  Landmark,
  LogOut,
  Menu,
  UserCheck,
  X,
} from 'lucide-react';
import {
  canManageAssets,
  canManageUsers,
  canViewAllUniversities,
  canViewExecutiveAnalytics,
} from '@/lib/auth';
import type { Asset, AssetIssue, BmnAssetItem, BmnDisposalProposal, DashboardSummary, UserProfile, UserRole, Utilization } from '@/lib/types';
import { getIssueCategory } from '@/lib/issue-category';
import { AssetList } from './asset-list';
import { ChangePasswordPanel } from './change-password-panel';
import { ExecutiveAnalytics } from './executive-analytics';
import { BmnIssueInventoryDashboard, classifyIssueCategory, classifySatkerType } from './bmn-issue-inventory-dashboard';
import { IssueManager } from './issue-manager';
import { MapCard } from './map-card';
import { UserRoleManager } from './user-role-manager';
import { BmnManager } from './bmn/bmn-manager';
import { matchesUniversityScope } from '@/lib/satker-utils';
import { OFFICIAL_SATKER_LIST } from '@/lib/satker-data';
import { DashboardUniversityFilter } from './dashboard-university-filter';
import { VerificationCenter } from './verification-center';
import { BulkAssetUploader } from './bulk-asset-uploader';
import { ReportsManager } from './reports-manager';

const nf = new Intl.NumberFormat('id-ID');

function StatusPill({
  children,
  tone = 'sky',
}: {
  children: React.ReactNode;
  tone?: 'sky' | 'emerald' | 'amber' | 'rose' | 'slate';
}) {
  const tones = {
    sky: 'bg-info-light text-primary',
    emerald: 'bg-success-light text-success-dark',
    amber: 'bg-warning-light text-warning-dark',
    rose: 'bg-error-light text-error-dark',
    slate: 'bg-card-grey text-gray-600',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

function SummaryCard({
  label,
  value,
  helper,
  icon: Icon,
}: {
  label: string;
  value: string;
  helper: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex flex-col justify-between rounded-card border border-border bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
          {label}
        </span>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
          <Icon className="h-6 w-6 text-primary" />
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-3xl font-bold tracking-tight text-foreground">{value}</h3>
        <p className="mt-1 text-xs font-medium text-secondary">{helper}</p>
      </div>
    </div>
  );
}

export function Dashboard({
  assets,
  summary,
  utilizations,
  issues,
  currentRole,
  fullName,
  universityName,
  onSignOut,
  onOpenMobileSidebar,
}: {
  assets: Asset[];
  summary: DashboardSummary;
  utilizations: Utilization[];
  issues: AssetIssue[];
  currentRole: UserRole;
  fullName: string;
  universityName: string | null;
  onSignOut: () => void;
  onOpenMobileSidebar?: () => void;
}) {
  const role = currentRole;
  const canViewAll = canViewAllUniversities(role);
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [currentAssets, setCurrentAssets] = useState(assets);
  const [currentUtilizations, setCurrentUtilizations] = useState(utilizations);
  const [currentIssues, setCurrentIssues] = useState(issues);

  useEffect(() => {
    setCurrentAssets(assets);
  }, [assets]);

  useEffect(() => {
    setCurrentUtilizations(utilizations);
  }, [utilizations]);

  useEffect(() => {
    setCurrentIssues(issues);
  }, [issues]);

  const universityOptions = useMemo(
    () => OFFICIAL_SATKER_LIST.map((s) => `[${s.kode_satker}] ${s.nama_satker}`),
    []
  );

  const effectiveUniversity = canViewAll ? selectedUniversity : universityName ?? '';

  const [activeHash, setActiveHash] = useState('');
  const [selectedAssetForDetail, setSelectedAssetForDetail] = useState<Asset | null>(null);
  const [pendingUsers, setPendingUsers] = useState<UserProfile[]>([]);
  const [pendingDisposals, setPendingDisposals] = useState<BmnDisposalProposal[]>([]);
  const [allDisposals, setAllDisposals] = useState<BmnDisposalProposal[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [bmnItems, setBmnItems] = useState<{
    alat_angkutan: BmnAssetItem[];
    khusus_tik: BmnAssetItem[];
    non_tik: BmnAssetItem[];
  }>({
    alat_angkutan: [],
    khusus_tik: [],
    non_tik: [],
  });

  useEffect(() => {
    let isActive = true;
    Promise.all(
      (['alat_angkutan', 'khusus_tik', 'non_tik'] as const).map(async (category) => {
        try {
          const res = await fetch(`/api/bmn/${category}`);
          if (!res.ok) return [category, []] as const;
          const json = await res.json();
          return [category, Array.isArray(json.data) ? (json.data as BmnAssetItem[]) : []] as const;
        } catch {
          return [category, []] as const;
        }
      })
    ).then((entries) => {
      if (!isActive) return;
      setBmnItems(Object.fromEntries(entries) as typeof bmnItems);
    });
    return () => {
      isActive = false;
    };
  }, []);

  const scopedAssets = useMemo(
    () =>
      effectiveUniversity
        ? currentAssets.filter((asset) => matchesUniversityScope(asset, effectiveUniversity))
        : currentAssets,
    [currentAssets, effectiveUniversity]
  );

  const scopedAssetIds = useMemo(() => new Set(scopedAssets.map((asset) => asset.id)), [scopedAssets]);

  const scopedUtilizations = useMemo(
    () => currentUtilizations.filter((item) => scopedAssetIds.has(item.asset_id)),
    [currentUtilizations, scopedAssetIds]
  );

  const scopedIssues = useMemo(
    () => currentIssues.filter((issue) => scopedAssetIds.has(issue.asset_id)),
    [currentIssues, scopedAssetIds]
  );

  const displayedAssets = useMemo(
    () =>
      scopedAssets.map((asset) => ({
        ...asset,
        has_active_issue: scopedIssues.some((issue) => issue.asset_id === asset.id && issue.status !== 'selesai'),
        active_issue_category: (() => {
          const activeIssue = scopedIssues.find((issue) => issue.asset_id === asset.id && issue.status !== 'selesai');
          return activeIssue ? getIssueCategory(activeIssue) : undefined;
        })(),
        has_active_utilization: scopedUtilizations.some(
          (item) => item.asset_id === asset.id && ['aktif', 'akan_berakhir'].includes(item.status)
        ),
      })),
    [scopedAssets, scopedIssues, scopedUtilizations]
  );

  const liveSummary = useMemo<DashboardSummary>(
    () => {
      const landArea = displayedAssets.reduce(
        (sum, a) => sum + (Number(a.luas_tanah_seluruhnya) || Number((a as any).luas) || 0),
        0
      );
      const buildingArea = displayedAssets.reduce(
        (sum, a) => {
          const lb = Number(a.luas_bangunan) || 0;
          const ltb = Number(a.luas_tapak_bangunan) || 0;
          return sum + (lb > 0 ? lb : ltb);
        },
        0
      );
      return {
        ...summary,
        total_land: displayedAssets.filter((asset) => asset.asset_type === 'land').length,
        total_building: displayedAssets.filter((asset) => asset.asset_type === 'building').length,
        total_land_area_m2: landArea,
        total_building_area_m2: buildingArea,
        verified_assets: displayedAssets.filter((asset) => asset.verification_status === 'terverifikasi').length,
        pending_verification: displayedAssets.filter(
          (asset) => asset.verification_status === 'menunggu_verifikasi'
        ).length,
        active_issues: scopedIssues.filter((issue) => issue.status !== 'selesai').length,
        active_utilizations: scopedUtilizations.filter((item) =>
          ['aktif', 'akan_berakhir'].includes(item.status)
        ).length,
      };
    },
    [displayedAssets, scopedIssues, scopedUtilizations, summary]
  );

  const issueCategoriesCounts = useMemo(() => {
    let perkaraHukum = 0;
    let sengketa = 0;
    let administrasi = 0;

    for (const issue of scopedIssues) {
      const category =
        (issue.kategori_kasus as 'Administrasi' | 'Perkara Hukum' | 'Sengketa') ||
        classifyIssueCategory(issue.issue_title, issue.issue_type);

      if (category === 'Perkara Hukum') {
        perkaraHukum += 1;
      } else if (category === 'Sengketa') {
        sengketa += 1;
      } else {
        administrasi += 1;
      }
    }

    return { perkaraHukum, sengketa, administrasi };
  }, [scopedIssues]);

  const scopedBmnCounts = useMemo(() => {
    if (!effectiveUniversity) {
      return {
        alat_angkutan: bmnItems.alat_angkutan.length,
        khusus_tik: bmnItems.khusus_tik.length,
        non_tik: bmnItems.non_tik.length,
      };
    }
    const filterFn = (item: BmnAssetItem) =>
      matchesUniversityScope(
        { campus_name: item.nama_satker, kode_satker: item.kode_satker, nama_satker: item.nama_satker } as any,
        effectiveUniversity
      );
    return {
      alat_angkutan: bmnItems.alat_angkutan.filter(filterFn).length,
      khusus_tik: bmnItems.khusus_tik.filter(filterFn).length,
      non_tik: bmnItems.non_tik.filter(filterFn).length,
    };
  }, [bmnItems, effectiveUniversity]);

  const satkerTypeCounts = useMemo(() => {
    if (effectiveUniversity) {
      const matched = OFFICIAL_SATKER_LIST.find(
        (s) =>
          `[${s.kode_satker}] ${s.nama_satker}` === effectiveUniversity ||
          s.nama_satker === effectiveUniversity ||
          s.kode_satker === effectiveUniversity
      );
      const rawType = matched ? classifySatkerType(matched.nama_satker) : 'PNBP';
      const typeLabel = rawType === 'SATKER PUSAT' || rawType === 'LLDIKTI' ? 'Pusat' : rawType;
      return {
        pusat: typeLabel === 'Pusat' ? 1 : 0,
        ptnbh: typeLabel === 'PTNBH' ? 1 : 0,
        blu: typeLabel === 'BLU' ? 1 : 0,
        pnbp: typeLabel === 'PNBP' ? 1 : 0,
        isFiltered: true,
        singleLabel: typeLabel,
      };
    }

    let pusat = 0;
    let ptnbh = 0;
    let blu = 0;
    let pnbp = 0;

    OFFICIAL_SATKER_LIST.forEach((s) => {
      const t = classifySatkerType(s.nama_satker);
      if (t === 'SATKER PUSAT' || t === 'LLDIKTI') {
        pusat += 1;
      } else if (t === 'PTNBH') {
        ptnbh += 1;
      } else if (t === 'BLU') {
        blu += 1;
      } else {
        pnbp += 1;
      }
    });

    return { pusat, ptnbh, blu, pnbp, isFiltered: false };
  }, [effectiveUniversity]);

  const executiveSummaryData = useMemo(() => {
    const totalAssetCount = displayedAssets.length;
    const totalNilaiPerolehan = displayedAssets.reduce((sum, a) => sum + (Number(a.nilai_perolehan) || 0), 0);
    const totalLandArea = liveSummary.total_land_area_m2;
    const totalBuildingArea = liveSummary.total_building_area_m2;

    const activeUtilCount = scopedUtilizations.filter((u) => typeof u.status === 'string' && ['aktif', 'akan_berakhir'].includes(u.status.toLowerCase())).length;
    const totalNilaiPnbp = scopedUtilizations.reduce((sum, u) => sum + (Number((u as any).nilai_sewa) || 0), 0);

    const activeIssueCount = scopedIssues.filter((i) => typeof i.status === 'string' && i.status.toLowerCase() !== 'selesai').length;
    const sengketaCount = scopedIssues.filter((i) => i.issue_type === 'sengketa' || (typeof i.issue_title === 'string' && i.issue_title.toLowerCase().includes('sengketa'))).length;

    const pendingDisposalCount = pendingDisposals.length;
    const approvedDisposalCount = pendingDisposals.filter((d) => d.status === 'disetujui').length;

    return {
      totalAssetCount,
      totalNilaiPerolehan,
      totalLandArea,
      totalBuildingArea,
      activeUtilCount,
      totalNilaiPnbp,
      activeIssueCount,
      sengketaCount,
      pendingDisposalCount,
      approvedDisposalCount,
    };
  }, [displayedAssets, liveSummary, scopedUtilizations, scopedIssues, pendingDisposals]);

  const canManage = canManageAssets(role);
  const showExecutiveAnalytics = canViewExecutiveAnalytics(role);
  const canManageUserRole = canManageUsers(role);

  useEffect(() => {
    async function fetchNotifs() {
      try {
        if (canManageUserRole) {
          const userRes = await fetch('/api/admin/users?status=pending');
          if (userRes.ok) {
            const userData = await userRes.json();
            setPendingUsers(userData.users || []);
          }
        }
        const dispRes = await fetch('/api/disposals');
        if (dispRes.ok) {
          const dispData = await dispRes.json();
          const proposals = dispData.proposals || [];
          setAllDisposals(proposals);
          const pendingList = proposals.filter((item: BmnDisposalProposal) => item.status === 'menunggu_verifikasi');
          setPendingDisposals(pendingList);
        }
      } catch (err) {
        console.error('Gagal mengambil data notifikasi:', err);
      }
    }
    fetchNotifs();
  }, [canManageUserRole]);

  const totalNotifCount = pendingUsers.length + pendingDisposals.length;

  const handleRefreshAssets = async () => {
    try {
      const res = await fetch('/api/mvp-data');
      if (res.ok) {
        const json = await res.json();
        if (json.assets) {
          setCurrentAssets(json.assets);
        }
      }
    } catch (err) {
      console.error('Gagal menyegarkan data aset:', err);
    }
  };

  const pageHash = activeHash || '#dashboard';
  const isDashboardPage = ['#dashboard', '#analytics', ''].includes(pageHash);

  useEffect(() => {
    const syncHash = () => setActiveHash(window.location.hash);
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const handleSelectAssetFromMap = (asset: Asset) => {
    setSelectedAssetForDetail(asset);
    window.location.hash = '#asset-list';
  };

  const getPageTitle = () => {
    switch (pageHash) {
      case '#dashboard':
        return role === 'Pimpinan Dashboard' ? 'Analitik Eksekutif Pimpinan' : 'Dashboard';
      case '#asset-list':
      case '#asset-bangunan-tanah':
        return 'Data Aset - Bangunan / Tanah';
      case '#asset-alat-angkutan':
        return 'Data Aset - Alat Angkut Bermotor';
      case '#asset-khusus-tik':
        return 'Data Aset - Mesin Khusus TIK';
      case '#asset-non-tik':
        return 'Data Aset - Mesin Peralatan Non TIK';
      case '#verification':
        return 'Verifikasi Aset';
      case '#upload':
        return 'Unggah Data Aset Massal';
      case '#issues':
        return 'Permasalahan Aset';
      case '#reports':
        return 'Laporan & Dokumen';
      case '#users':
        return 'Manajemen User & Role';
      case '#analytics':
        return 'Analitik Eksekutif';
      case '#change-password':
        return 'Ubah Password';
      default:
        return 'Dashboard';
    }
  };

  function handleAssetsChange(nextAssets: Asset[]) {
    const nextAssetIds = new Set(nextAssets.map((asset) => asset.id));
    const scopedIds = new Set(scopedAssets.map((asset) => asset.id));
    setCurrentAssets((current) =>
      effectiveUniversity
        ? [...current.filter((asset) => asset.campus_name !== effectiveUniversity), ...nextAssets]
        : nextAssets
    );
    setCurrentIssues((current) =>
      current.filter((issue) =>
        effectiveUniversity && !scopedIds.has(issue.asset_id) ? true : nextAssetIds.has(issue.asset_id)
      )
    );
  }

  function handleUtilizationsChange(nextUtilizations: Utilization[]) {
    const scopedIds = new Set(scopedAssets.map((asset) => asset.id));
    setCurrentUtilizations((current) =>
      effectiveUniversity
        ? [...current.filter((item) => !scopedIds.has(item.asset_id)), ...nextUtilizations]
        : nextUtilizations
    );
  }

  function handleIssuesChange(nextIssues: AssetIssue[]) {
    const scopedIds = new Set(scopedAssets.map((asset) => asset.id));
    setCurrentIssues((current) =>
      effectiveUniversity
        ? [...current.filter((issue) => !scopedIds.has(issue.asset_id)), ...nextIssues]
        : nextIssues
    );
  }

  return (
    <main className="flex min-h-screen w-full flex-col overflow-x-hidden bg-muted lg:pl-[280px]">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 flex h-[90px] w-full shrink-0 items-center justify-between border-b border-border bg-white px-5 md:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open menu"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl ring-1 ring-border text-foreground transition-all duration-300 hover:ring-primary lg:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl ring-1 transition-all duration-300 ${isNotifOpen
                  ? 'ring-primary text-primary bg-sky-50'
                  : 'ring-border text-secondary hover:ring-primary hover:text-primary'
                }`}
              aria-label="Notifications"
            >
              <Bell className="h-6 w-6" />
              {totalNotifCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-xs font-black text-white shadow-md shadow-rose-500/30 animate-pulse">
                  {totalNotifCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {isNotifOpen && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="grid h-8 w-8 place-items-center rounded-xl bg-sky-100 text-sky-700">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900 leading-tight">Pemberitahuan Sistem</h4>
                      <p className="text-[11px] text-slate-500 font-medium">{totalNotifCount} usulan & persetujuan butuh tindakan</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsNotifOpen(false)}
                    className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {/* Notification 1: Pending Users */}
                  {canManageUserRole && (
                    <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                          <UserCheck className="h-4 w-4 text-sky-600" /> Approval User Baru
                        </span>
                        <span className="rounded-full bg-sky-200/80 px-2 py-0.5 text-[10px] font-black text-sky-800">
                          {pendingUsers.length} User
                        </span>
                      </div>
                      {pendingUsers.length > 0 ? (
                        <>
                          <p className="text-xs text-slate-600 font-medium leading-snug">
                            Ada {pendingUsers.length} pendaftaran user dari Satker yang menunggu persetujuan Admin.
                          </p>
                          <a
                            href="#users"
                            onClick={() => {
                              window.location.hash = '#users';
                              setIsNotifOpen(false);
                            }}
                            className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#165DFF] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-blue-600 transition"
                          >
                            Proses User di Menu Users →
                          </a>
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-500 font-medium">Tidak ada registrasi user baru yang menunggu.</p>
                      )}
                    </div>
                  )}

                  {/* Notification 2: Pending Disposal Proposals */}
                  <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                        <FileSpreadsheet className="h-4 w-4 text-amber-600" /> Usulan Penghapusan Satker
                      </span>
                      <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-black text-amber-800">
                        {pendingDisposals.length} Usulan
                      </span>
                    </div>
                    {pendingDisposals.length > 0 ? (
                      <>
                        <p className="text-xs text-slate-600 font-medium leading-snug">
                          Ada {pendingDisposals.length} usulan penghapusan BMN baru dari Satker yang perlu diproses.
                        </p>
                        <div className="space-y-1">
                          {pendingDisposals.slice(0, 3).map((disp) => (
                            <div key={disp.id} className="text-[11px] text-slate-700 bg-white p-2 rounded-lg border border-amber-200/60 font-semibold truncate">
                              📄 {disp.no_surat_permohonan} ({disp.nama_satker})
                            </div>
                          ))}
                        </div>
                        <a
                          href="#disposal"
                          onClick={() => {
                            window.location.hash = '#disposal';
                            setIsNotifOpen(false);
                          }}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700 transition mt-1"
                        >
                          Proses di Menu Penghapusan →
                        </a>
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-500 font-medium">Belum ada usulan penghapusan BMN yang menunggu.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 border-l border-border pl-3">
            <div className="hidden text-right md:block">
              <p className="text-sm font-semibold text-foreground">{fullName.replace(/^Operator\s+/i, '') || fullName}</p>
              <p className="text-xs text-secondary">{role}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-sm font-bold text-white ring-2 ring-border shadow-md">
              {(fullName.replace(/^Operator\s+/i, '') || fullName).charAt(0)}
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Keluar"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl ring-1 ring-border text-secondary transition-all duration-300 hover:ring-error hover:text-error"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <div className="flex-1 p-5 md:p-8">
        {/* Page Title & Actions */}
        <div className="mb-6 flex flex-col justify-between gap-4 md:mb-8 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold text-foreground md:text-3xl mb-1">{getPageTitle()}</h1>
            <p className="text-sm text-secondary">
              Scope:{' '}
              <strong className="text-foreground font-bold">
                {effectiveUniversity || universityName || 'Seluruh Perguruan Tinggi'}
              </strong>
            </p>
          </div>
        </div>

        {/* Campus Filter */}
        <section className="mb-6 rounded-card border border-border bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h3 className="font-bold text-foreground">Filter Universitas / LLDIKTI</h3>
              <p className="mt-1 text-sm text-secondary">
                {canViewAll
                  ? 'Filter data aset, permasalahan, dan laporan berdasarkan Universitas / LLDIKTI terdaftar.'
                  : 'Data difilter secara otomatis berdasarkan wilayah penugasan Operator Kampus.'}
              </p>
            </div>
            {canViewAll ? (
              <DashboardUniversityFilter
                value={selectedUniversity}
                onChange={(val) => setSelectedUniversity(val)}
              />
            ) : (
              <div className="inline-flex items-center gap-2.5 rounded-2xl bg-slate-100/90 border border-slate-200 px-4 py-2.5 text-sm font-extrabold text-slate-800 shadow-2xs select-none">
                <Building2 className="h-4.5 w-4.5 text-primary shrink-0" />
                <span>{universityName || 'Universitas / LLDIKTI Penugasan Anda'}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-600 uppercase tracking-wider">
                  🔒 Khusus Kampus Anda
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Dashboard Cards & Map */}
        {isDashboardPage && (
          <>
            {/* Executive Summary Top Cards (3 Kolom: Satker, Total Aset BMN, Total Permasalahan BMN) */}
            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-6 md:mb-8">
              {/* Card 1: Total Satker (Paling Kiri) */}
              <div className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-white p-5 shadow-xs transition-all hover:shadow-md hover:border-indigo-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Total Satker</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                    <Building2 className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-black text-[#080C1A]">
                    {nf.format(effectiveUniversity ? 1 : OFFICIAL_SATKER_LIST.length)} <span className="text-xs font-bold text-slate-400">Satker</span>
                  </div>
                  <p className="mt-0.5 text-xs font-extrabold text-indigo-700">
                    {effectiveUniversity ? 'Satker Terpilih' : 'Satuan Kerja'}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2 text-[11px] font-bold">
                    {satkerTypeCounts.isFiltered ? (
                      <span className="text-indigo-700">Pola Satker: {satkerTypeCounts.singleLabel}</span>
                    ) : (
                      <>
                        <span className="text-slate-600">Pusat: {satkerTypeCounts.pusat}</span>
                        <span className="text-amber-600">PTNBH: {satkerTypeCounts.ptnbh}</span>
                        <span className="text-blue-600">BLU: {satkerTypeCounts.blu}</span>
                        <span className="text-slate-700">PNBP: {satkerTypeCounts.pnbp}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Card 2: Total Aset BMN (Tengah) */}
              <div className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-white p-5 shadow-xs transition-all hover:shadow-md hover:border-emerald-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Total Aset BMN</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                    <Landmark className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                      <div className="text-2xl font-black text-[#080C1A]">
                        {nf.format(executiveSummaryData.totalAssetCount)} <span className="text-xs font-bold text-slate-400">NUP</span>
                      </div>
                      <p className="mt-0.5 text-xs font-extrabold text-emerald-700">
                        Rp {nf.format(executiveSummaryData.totalNilaiPerolehan)}
                      </p>
                    </div>
                    <div className="text-left sm:text-right text-[11px] leading-tight space-y-1">
                      <div className="text-slate-600">
                        <span>Jumlah Tanah: </span>
                        <strong className="font-extrabold text-[#080C1A]">{nf.format(liveSummary.total_land)} NUP</strong>
                        <span className="text-slate-300"> • </span>
                        <strong className="font-extrabold text-emerald-700">{nf.format(Math.round(executiveSummaryData.totalLandArea))} m² Tanah</strong>
                      </div>
                      <div className="text-slate-600">
                        <span>Jumlah Bangunan: </span>
                        <strong className="font-extrabold text-[#080C1A]">{nf.format(liveSummary.total_building)} NUP</strong>
                        <span className="text-slate-300"> • </span>
                        <strong className="font-extrabold text-sky-700">{nf.format(Math.round(executiveSummaryData.totalBuildingArea))} m² Bangunan</strong>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 text-blue-600">
                      🚗 Angkutan: {nf.format(scopedBmnCounts.alat_angkutan)} NUP
                    </span>
                    <span className="inline-flex items-center gap-1 text-violet-600">
                      💻 TIK: {nf.format(scopedBmnCounts.khusus_tik)} NUP
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-600">
                      ⚙️ Non-TIK: {nf.format(scopedBmnCounts.non_tik)} NUP
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Total Permasalahan BMN (Kanan) */}
              <div className="relative overflow-hidden rounded-3xl border border-rose-100 bg-white p-5 shadow-xs transition-all hover:shadow-md hover:border-rose-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Total Permasalahan BMN</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
                    <CircleAlert className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-black text-[#080C1A]">
                    {nf.format(scopedIssues.length)} <span className="text-xs font-bold text-slate-400">Kasus</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-extrabold">
                    <span className="text-rose-600">
                      {nf.format(executiveSummaryData.activeIssueCount)} Kasus Dalam Proses
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-emerald-600">
                      {nf.format(scopedIssues.length - executiveSummaryData.activeIssueCount)} Kasus Selesai
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 text-rose-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shrink-0" />
                      Perkara Hukum: {nf.format(issueCategoriesCounts.perkaraHukum)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                      Sengketa: {nf.format(issueCategoriesCounts.sengketa)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                      Administrasi: {nf.format(issueCategoriesCounts.administrasi)}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <div className="mb-6">
              <MapCard assets={displayedAssets} utilizations={scopedUtilizations} onSelectAsset={handleSelectAssetFromMap} />
            </div>

            {/* Executive Analytics (Ringkasan Analitik & Portofolio BMN) */}
            <ExecutiveAnalytics
              assets={displayedAssets}
              summary={liveSummary}
              utilizations={scopedUtilizations}
              issues={scopedIssues}
              disposals={allDisposals}
              bmnItems={bmnItems}
            />

            {/* Executive Dashboard Inventarisasi Masalah BMN (Sesuai Referensi Resmi Kemdiktisaintek) */}
            <BmnIssueInventoryDashboard
              assets={displayedAssets}
              issues={scopedIssues}
              selectedUniversity={effectiveUniversity}
              onSelectUniversity={(uni) => setSelectedUniversity(uni)}
            />
          </>
        )}

        {/* Sub-Menu 1: Bangunan / Tanah */}
        {['#asset-list', '#asset-bangunan-tanah'].includes(pageHash) && (
          <section className="mt-6" id="asset-list">
            <AssetList
              key={`assets-${effectiveUniversity || 'all'}-${pageHash}`}
              assets={displayedAssets}
              currentRole={role}
              currentUniversity={universityName}
              onAssetsChange={handleAssetsChange}
              initialViewingAsset={selectedAssetForDetail}
              onCloseDetail={() => setSelectedAssetForDetail(null)}
            />
          </section>
        )}

        {/* Centralized Verification Center (Khusus Superadmin) */}
        {pageHash === '#verification' && role === 'Superadmin' && (
          <section className="mt-6" id="verification">
            <VerificationCenter
              key={`verification-${effectiveUniversity || 'all'}`}
              assets={displayedAssets}
              currentRole={role}
              currentUniversity={universityName}
              onAssetsChange={handleAssetsChange}
              onStatusChanged={handleRefreshAssets}
            />
          </section>
        )}

        {/* Bulk Asset Uploader */}
        {pageHash === '#upload' && (
          <section className="mt-6" id="upload">
            <BulkAssetUploader
              userRole={role}
              universityName={universityName}
              onUploadSuccess={handleRefreshAssets}
            />
          </section>
        )}

        {/* Sub-Menu 2: Alat Angkut Bermotor */}
        {pageHash === '#asset-alat-angkutan' && (
          <section className="mt-6">
            <BmnManager
              category="alat_angkutan"
              categoryTitle="Data Aset - Alat Angkut Bermotor"
              defaultJenisBmn="ALAT ANGKUTAN BERMOTOR"
              isOperator={role === 'Operator Kampus'}
            />
          </section>
        )}

        {/* Sub-Menu 3: Mesin Khusus TIK */}
        {pageHash === '#asset-khusus-tik' && (
          <section className="mt-6">
            <BmnManager
              category="khusus_tik"
              categoryTitle="Data Aset - Mesin Khusus TIK"
              defaultJenisBmn="MESIN PERALATAN KHUSUS TIK"
              isOperator={role === 'Operator Kampus'}
            />
          </section>
        )}

        {/* Sub-Menu 4: Mesin Peralatan Non TIK */}
        {pageHash === '#asset-non-tik' && (
          <section className="mt-6">
            <BmnManager
              category="non_tik"
              categoryTitle="Data Aset - Mesin Peralatan Non TIK"
              defaultJenisBmn="MESIN PERALATAN NON TIK"
              isOperator={role === 'Operator Kampus'}
            />
          </section>
        )}




        {/* Issue Manager */}
        {pageHash === '#issues' && (
          <section className="mt-6" id="issues">
            <IssueManager
              key={`issues-${effectiveUniversity || 'all'}`}
              assets={displayedAssets}
              issues={scopedIssues}
              canManage={canManage}
              onIssuesChange={handleIssuesChange}
            />
          </section>
        )}

        {/* Reports Section */}
        {pageHash === '#reports' && (
          <ReportsManager
            assets={currentAssets}
            utilizations={currentUtilizations}
            issues={currentIssues}
            currentRole={role}
            universityOptions={universityOptions}
            universityName={universityName}
          />
        )}

        {/* User Role & Approval Manager */}
        {pageHash === '#users' && canManageUserRole && (
          <UserRoleManager
            currentRole={role}
            campusOptions={universityOptions}
          />
        )}

        {/* Change Password Panel */}
        {pageHash === '#change-password' && (
          <ChangePasswordPanel visible />
        )}
      </div>
    </main>
  );
}
