'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BadgeCheck,
  Bell,
  Building2,
  CheckCheck,
  CheckCircle2,
  CircleAlert,
  FileSpreadsheet,
  FileText,
  Landmark,
  LogOut,
  Menu,
  RefreshCw,
  UserCheck,
  X,
} from 'lucide-react';
import {
  canManageAssets,
  canManageUsers,
  canViewAllUniversities,
  canViewExecutiveAnalytics,
} from '@/lib/auth';
import type { ActivityLogItem, Asset, AssetIssue, BmnAssetItem, BmnDisposalProposal, DashboardSummary, UserProfile, UserRole, Utilization } from '@/lib/types';
import { getIssueCategory } from '@/lib/issue-category';
import { AssetList } from './asset-list';
import { ChangePasswordPanel } from './change-password-panel';
import { ExecutiveAnalytics } from './executive-analytics';
import { BmnIssueInventoryDashboard, classifyIssueCategory, classifySatkerType } from './bmn-issue-inventory-dashboard';
import { IssueManager } from './issue-manager';
import { MapCard } from './map-card';
import { UserRoleManager } from './user-role-manager';
import { ActivityLogManager } from './activity-log-manager';
import { SatkerManager } from './satker-manager';
import { BmnManager } from './bmn/bmn-manager';
import { PtnbhProposalDesign } from './ptnbh/ptnbh-proposal-design';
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
  const [recentActivities, setRecentActivities] = useState<ActivityLogItem[]>([]);
  const [pendingDisposals, setPendingDisposals] = useState<BmnDisposalProposal[]>([]);
  const [allDisposals, setAllDisposals] = useState<BmnDisposalProposal[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isNotifLoading, setIsNotifLoading] = useState(false);
  const [lastReadNotifSig, setLastReadNotifSig] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem('smart_dikti_notif_read_sig') || '';
    } catch {
      return '';
    }
  });
  const notifContainerRef = useRef<HTMLDivElement | null>(null);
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
    () =>
      currentIssues.filter((issue) => {
        if (issue.asset_id != null && scopedAssetIds.has(issue.asset_id)) return true;
        if (!effectiveUniversity) return true;
        const satkerName = (issue.source_satker || '').toLowerCase();
        const satkerCode = (issue.source_kode_satker || '').toLowerCase();
        const scopeNorm = effectiveUniversity.toLowerCase();
        return Boolean(
          (satkerName && (satkerName.includes(scopeNorm) || scopeNorm.includes(satkerName))) ||
          (satkerCode && scopeNorm.includes(satkerCode))
        );
      }),
    [currentIssues, scopedAssetIds, effectiveUniversity]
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
    const sengketaCount = scopedIssues.filter((i) => (i.issue_type || '').toLowerCase().includes('sengketa') || (typeof i.issue_title === 'string' && i.issue_title.toLowerCase().includes('sengketa'))).length;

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

  const fetchNotifs = useCallback(async () => {
    setIsNotifLoading(true);
    try {
      const tasks: Promise<void>[] = [];

      if (canManageUserRole) {
        tasks.push(
          fetch('/api/admin/users?status=pending', { cache: 'no-store' })
            .then(async (res) => {
              if (!res.ok) return;
              const userData = await res.json();
              setPendingUsers(userData.users || []);
            })
            .catch(() => undefined)
        );
        tasks.push(
          fetch('/api/admin/activity-logs?limit=5', { cache: 'no-store' })
            .then(async (res) => {
              if (!res.ok) return;
              const logData = await res.json();
              setRecentActivities(Array.isArray(logData.logs) ? logData.logs : []);
            })
            .catch(() => undefined)
        );
      }

      tasks.push(
        fetch('/api/disposals', { cache: 'no-store' })
          .then(async (res) => {
            if (!res.ok) return;
            const dispData = await res.json();
            const proposals = dispData.proposals || [];
            setAllDisposals(proposals);
            const pendingList = proposals.filter((item: BmnDisposalProposal) => item.status === 'menunggu_verifikasi');
            setPendingDisposals(pendingList);
          })
          .catch(() => undefined)
      );

      await Promise.all(tasks);
    } catch (err) {
      console.error('Gagal mengambil data notifikasi:', err);
    } finally {
      setIsNotifLoading(false);
    }
  }, [canManageUserRole]);

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 60_000);
    return () => clearInterval(interval);
  }, [fetchNotifs]);

  useEffect(() => {
    if (!isNotifOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isNotifOpen]);

  const pendingVerificationAssets = useMemo(
    () =>
      role === 'Superadmin'
        ? displayedAssets.filter((asset) => asset.verification_status === 'menunggu_verifikasi')
        : [],
    [displayedAssets, role]
  );

  const activeIssuesList = useMemo(
    () => scopedIssues.filter((issue) => (issue.status || '').toLowerCase() !== 'selesai'),
    [scopedIssues]
  );

  const highPriorityActiveIssues = useMemo(
    () =>
      activeIssuesList.filter((issue) =>
        ['tinggi', 'kritis', 'high', 'critical'].includes((issue.priority || '').toLowerCase())
      ),
    [activeIssuesList]
  );

  const totalNotifCount =
    (canManageUserRole ? pendingUsers.length : 0) +
    pendingVerificationAssets.length +
    activeIssuesList.length;

  const latestActivityId = recentActivities[0]?.id ?? 0;
  const currentNotifSignature = `${pendingUsers.length}|${pendingVerificationAssets.length}|${activeIssuesList.length}|${latestActivityId}`;
  const hasUnreadNotifs = totalNotifCount > 0 && lastReadNotifSig !== currentNotifSignature;

  const handleMarkNotifsRead = () => {
    setLastReadNotifSig(currentNotifSignature);
    try {
      window.localStorage.setItem('smart_dikti_notif_read_sig', currentNotifSignature);
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleToggleNotif = () => {
    setIsNotifOpen((prev) => {
      const next = !prev;
      if (next) {
        fetchNotifs();
      }
      return next;
    });
  };

  const navigateFromNotif = (targetHash: string) => {
    window.location.hash = targetHash;
    window.dispatchEvent(new Event('hashchange'));
    setIsNotifOpen(false);
  };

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
      case '#analytics':
        return 'Dashboard';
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
      case '#ptnbh-kerjasama':
        return 'Pemanfaatan PTNBH';
      case '#reports':
        return 'Laporan & Dokumen';
      case '#satker':
        return 'Master Satuan Kerja';
      case '#users':
        return 'Manajemen User & Role';
      case '#activity-logs':
        return 'Log Aktivitas Pengguna';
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
      current.filter((issue) => {
        if (issue.asset_id == null) return true;
        return effectiveUniversity && !scopedIds.has(issue.asset_id) ? true : nextAssetIds.has(issue.asset_id);
      })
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
        ? [
            ...current.filter((issue) => issue.asset_id != null && !scopedIds.has(issue.asset_id)),
            ...nextIssues,
          ]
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
          <div ref={notifContainerRef} className="relative">
            <button
              type="button"
              onClick={handleToggleNotif}
              aria-expanded={isNotifOpen}
              aria-haspopup="dialog"
              title="Notifikasi Sistem"
              className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl ring-1 transition-all duration-300 ${isNotifOpen
                  ? 'ring-primary text-primary bg-sky-50'
                  : 'ring-border text-secondary hover:ring-primary hover:text-primary'
                }`}
              aria-label="Notifications"
            >
              <Bell className="h-6 w-6" />
              {hasUnreadNotifs && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white shadow-md shadow-rose-500/30 animate-pulse">
                  {totalNotifCount > 99 ? '99+' : totalNotifCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {isNotifOpen && (
              <div className="absolute right-0 mt-3 w-80 sm:w-[410px] rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="grid h-8 w-8 place-items-center rounded-xl bg-sky-100 text-sky-700">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900 leading-tight">Pemberitahuan Sistem</h4>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {nf.format(totalNotifCount)} item memerlukan perhatian
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        fetchNotifs();
                        handleRefreshAssets();
                      }}
                      disabled={isNotifLoading}
                      title="Segarkan Notifikasi"
                      className="grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-sky-100 hover:text-sky-700 transition disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isNotifLoading ? 'animate-spin' : ''}`} />
                    </button>
                    {hasUnreadNotifs && (
                      <button
                        type="button"
                        onClick={handleMarkNotifsRead}
                        title="Tandai Sudah Dibaca"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 transition"
                      >
                        <CheckCheck className="h-3 w-3" /> Dibaca
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsNotifOpen(false)}
                      title="Tutup"
                      className="grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {/* Notification 1: Pending Users (Superadmin) */}
                  {canManageUserRole && (
                    <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                          <UserCheck className="h-4 w-4 text-sky-600" /> Approval User Baru
                        </span>
                        <span className="rounded-full bg-sky-200/80 px-2 py-0.5 text-[10px] font-black text-sky-800">
                          {nf.format(pendingUsers.length)} User
                        </span>
                      </div>
                      {pendingUsers.length > 0 ? (
                        <>
                          <p className="text-xs text-slate-600 font-medium leading-snug">
                            Ada {nf.format(pendingUsers.length)} pendaftaran user dari Satker yang menunggu persetujuan Admin.
                          </p>
                          <div className="space-y-1">
                            {pendingUsers.slice(0, 3).map((u) => (
                              <div key={u.id} className="truncate rounded-lg border border-sky-200/60 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                                {u.full_name} ({u.email})
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateFromNotif('#users')}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#165DFF] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-blue-600 transition"
                          >
                            Proses di Menu User &amp; Role →
                          </button>
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-500 font-medium">Tidak ada registrasi user baru yang menunggu.</p>
                      )}
                    </div>
                  )}

                  {/* Notification 2: Verifikasi Aset Menunggu (Superadmin) */}
                  {role === 'Superadmin' && (
                    <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                          <BadgeCheck className="h-4 w-4 text-amber-600" /> Verifikasi Aset Menunggu
                        </span>
                        <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-black text-amber-800">
                          {nf.format(pendingVerificationAssets.length)} Aset
                        </span>
                      </div>
                      {pendingVerificationAssets.length > 0 ? (
                        <>
                          <p className="text-xs text-slate-600 font-medium leading-snug">
                            Terdapat {nf.format(pendingVerificationAssets.length)} pengajuan aset Satker menunggu verifikasi Superadmin.
                          </p>
                          <div className="space-y-1">
                            {pendingVerificationAssets.slice(0, 3).map((item) => (
                              <div key={item.id} className="truncate rounded-lg border border-amber-200/60 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                                {item.asset_name} — {item.campus_name || item.nama_satker || '-'}
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateFromNotif('#verification')}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700 transition"
                          >
                            Buka Pusat Verifikasi →
                          </button>
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-500 font-medium">Semua data aset telah diverifikasi.</p>
                      )}
                    </div>
                  )}

                  {/* Notification 3: Permasalahan Aset Aktif (Superadmin & Operator Kampus) */}
                  <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                        <CircleAlert className="h-4 w-4 text-rose-600" /> Permasalahan Aset Aktif
                      </span>
                      <span className="rounded-full bg-rose-200/80 px-2 py-0.5 text-[10px] font-black text-rose-800">
                        {nf.format(activeIssuesList.length)} Kasus
                      </span>
                    </div>
                    {activeIssuesList.length > 0 ? (
                      <>
                        <p className="text-xs text-slate-600 font-medium leading-snug">
                          {nf.format(activeIssuesList.length)} permasalahan aset masih dalam proses
                          {highPriorityActiveIssues.length > 0
                            ? ` (${nf.format(highPriorityActiveIssues.length)} prioritas tinggi/kritis).`
                            : '.'}
                        </p>
                        <div className="space-y-1">
                          {(highPriorityActiveIssues.length > 0 ? highPriorityActiveIssues : activeIssuesList)
                            .slice(0, 3)
                            .map((issue) => (
                              <div key={issue.id} className="truncate rounded-lg border border-rose-200/60 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                                {issue.issue_title}
                              </div>
                            ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateFromNotif('#issues')}
                          className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700 transition"
                        >
                          Lihat Daftar Permasalahan →
                        </button>
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-500 font-medium">Tidak ada permasalahan aset aktif saat ini.</p>
                    )}
                  </div>

                  {/* Notification 4: Aktivitas Terbaru Sistem (Superadmin) */}
                  {canManageUserRole && (
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                          <Activity className="h-4 w-4 text-indigo-600" /> Aktivitas Terbaru Sistem
                        </span>
                        <span className="rounded-full bg-indigo-200/80 px-2 py-0.5 text-[10px] font-black text-indigo-800">
                          {recentActivities.length} Log
                        </span>
                      </div>
                      {recentActivities.length > 0 ? (
                        <>
                          <div className="space-y-1">
                            {recentActivities.slice(0, 4).map((log) => (
                              <div key={log.id} className="rounded-lg border border-indigo-200/60 bg-white px-2.5 py-1.5 text-[11px]">
                                <div className="font-bold text-slate-800 truncate">{log.description}</div>
                                <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-500">
                                  <span className="truncate">{log.user_name || log.user_email || 'Sistem'}</span>
                                  <span className="shrink-0 font-mono">
                                    {new Intl.DateTimeFormat('id-ID', {
                                      timeZone: 'Asia/Jakarta',
                                      day: '2-digit',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    }).format(new Date(log.created_at))}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateFromNotif('#activity-logs')}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition"
                          >
                            Buka Log Aktivitas →
                          </button>
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-500 font-medium">Belum ada log aktivitas terbaru.</p>
                      )}
                    </div>
                  )}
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
                  <div className="text-2xl font-black text-[#080C1A]">
                    {nf.format(executiveSummaryData.totalAssetCount)} <span className="text-xs font-bold text-slate-400">NUP</span>
                  </div>
                  <p className="mt-0.5 text-xs font-extrabold text-emerald-700">
                    Rp {nf.format(executiveSummaryData.totalNilaiPerolehan)}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      🗺️ Tanah: {nf.format(liveSummary.total_land)} NUP
                    </span>
                    <span className="inline-flex items-center gap-1 text-sky-700" title={`${nf.format(Math.round(executiveSummaryData.totalBuildingArea))} m²`}>
                      🏢 Bangunan: {nf.format(liveSummary.total_building)} NUP
                    </span>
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

        {/* Menu Baru: Desain UI Usulan Kerja Sama / Optimalisasi BMN PTNBH */}
        {pageHash === '#ptnbh-kerjasama' && (
          <PtnbhProposalDesign
            currentRole={role}
            universityName={universityName}
          />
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

        {/* Satuan Kerja Manager (Khusus Superadmin) */}
        {pageHash === '#satker' && canManageUserRole && (
          <SatkerManager />
        )}

        {/* User Role & Approval Manager */}
        {pageHash === '#users' && canManageUserRole && (
          <UserRoleManager
            currentRole={role}
            campusOptions={universityOptions}
          />
        )}

        {/* Activity Logs Manager (Khusus Superadmin) */}
        {pageHash === '#activity-logs' && canManageUserRole && (
          <ActivityLogManager />
        )}

        {/* Change Password Panel */}
        {pageHash === '#change-password' && (
          <ChangePasswordPanel visible />
        )}
      </div>
    </main>
  );
}
