'use client';

import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Activity,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileEdit,
  Globe,
  Monitor,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { ActivityLogItem, ActivityLogResponse } from '@/lib/types';

const nf = new Intl.NumberFormat('id-ID');

const MODULE_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'Semua Modul' },
  { value: 'AUTH', label: 'Autentikasi' },
  { value: 'DATA_ASET', label: 'Data Aset' },
  { value: 'LAMPIRAN', label: 'Lampiran' },
  { value: 'KIB', label: 'Cetak KIB' },
  { value: 'BMN', label: 'BMN (Angkutan/TIK/Non-TIK)' },
  { value: 'PERMASALAHAN', label: 'Permasalahan Aset' },
  { value: 'PROGRES_MASALAH', label: 'Progres Permasalahan' },
  { value: 'USER_MANAGEMENT', label: 'Manajemen User' },
  { value: 'SATKER', label: 'Satuan Kerja' },
];

const ACTION_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'Semua Aksi' },
  { value: 'LOGIN', label: 'Login' },
  { value: 'LOGIN_FAILED', label: 'Login Gagal' },
  { value: 'LOGOUT', label: 'Logout' },
  { value: 'REGISTER', label: 'Registrasi' },
  { value: 'CHANGE_PASSWORD', label: 'Ubah Password' },
  { value: 'CREATE', label: 'Tambah Data' },
  { value: 'UPDATE', label: 'Edit Data' },
  { value: 'DELETE', label: 'Hapus Data' },
  { value: 'BULK_UPLOAD', label: 'Unggah Massal' },
  { value: 'UPLOAD', label: 'Upload Berkas' },
  { value: 'RENAME', label: 'Rename Berkas' },
  { value: 'PRINT_KIB', label: 'Cetak KIB' },
  { value: 'APPROVE', label: 'Approve User' },
  { value: 'REJECT', label: 'Reject User' },
];

const MODULE_META: Record<string, { label: string; className: string }> = {
  AUTH: { label: 'Autentikasi', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  DATA_ASET: { label: 'Data Aset', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  LAMPIRAN: { label: 'Lampiran', className: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  KIB: { label: 'Cetak KIB', className: 'bg-violet-50 text-violet-700 border-violet-200' },
  BMN: { label: 'BMN', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  PERMASALAHAN: { label: 'Permasalahan', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  PROGRES_MASALAH: { label: 'Progres Masalah', className: 'bg-orange-50 text-orange-700 border-orange-200' },
  USER_MANAGEMENT: { label: 'Manajemen User', className: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' },
  SATKER: { label: 'Satuan Kerja', className: 'bg-teal-50 text-teal-700 border-teal-200' },
};

const ACTION_META: Record<string, { label: string; className: string }> = {
  LOGIN: { label: 'Login', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  LOGIN_FAILED: { label: 'Login Gagal', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  LOGOUT: { label: 'Logout', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  REGISTER: { label: 'Registrasi', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  CHANGE_PASSWORD: { label: 'Ubah Password', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  CREATE: { label: 'Tambah', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  UPDATE: { label: 'Ubah', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  DELETE: { label: 'Hapus', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  BULK_UPLOAD: { label: 'Impor Excel', className: 'bg-teal-50 text-teal-700 border-teal-200' },
  UPLOAD: { label: 'Upload', className: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  RENAME: { label: 'Rename', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  PRINT_KIB: { label: 'Cetak KIB', className: 'bg-violet-50 text-violet-700 border-violet-200' },
  APPROVE: { label: 'Approve', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  REJECT: { label: 'Reject', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

function formatDateTimeWib(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

type FetchState = {
  key: string;
  data: ActivityLogResponse | null;
  error: string | null;
};

export function ActivityLogManager() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [userEmailFilter, setUserEmailFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [limit, setLimit] = useState(25);
  const [page, setPage] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (moduleFilter !== 'ALL') params.set('module', moduleFilter);
    if (actionFilter !== 'ALL') params.set('action', actionFilter);
    if (userEmailFilter !== 'ALL') params.set('userEmail', userEmailFilter);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    params.set('limit', String(limit));
    params.set('offset', String(page * limit));
    return params.toString();
  }, [debouncedSearch, moduleFilter, actionFilter, userEmailFilter, dateFrom, dateTo, limit, page]);

  const queryKey = `${queryParams}&_r=${refreshTick}`;

  const [fetchState, setFetchState] = useState<FetchState>({
    key: '',
    data: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/activity-logs?${queryParams}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error || `Gagal memuat log aktivitas (HTTP ${res.status})`);
        }
        return json as ActivityLogResponse;
      })
      .then((data) => {
        if (!active) return;
        setFetchState({ key: queryKey, data, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setFetchState((prev) => ({
          key: queryKey,
          data: prev.data,
          error: err instanceof Error ? err.message : 'Gagal mengambil log aktivitas.',
        }));
      });

    return () => {
      active = false;
    };
  }, [queryParams, queryKey]);

  const isLoading = fetchState.key !== queryKey;
  const data = fetchState.data;
  const error = fetchState.error;
  const logs = data?.logs ?? [];
  const total = data?.total ?? 0;
  const summary = data?.summary ?? {
    totalAll: 0,
    totalToday: 0,
    activeUsersToday: 0,
    totalMutations: 0,
  };
  const userOptions = data?.users ?? [];

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startRow = total === 0 ? 0 : page * limit + 1;
  const endRow = Math.min((page + 1) * limit, total);

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    moduleFilter !== 'ALL' ||
    actionFilter !== 'ALL' ||
    userEmailFilter !== 'ALL' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setModuleFilter('ALL');
    setActionFilter('ALL');
    setUserEmailFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(0);
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const exportParams = new URLSearchParams();
      if (debouncedSearch) exportParams.set('search', debouncedSearch);
      if (moduleFilter !== 'ALL') exportParams.set('module', moduleFilter);
      if (actionFilter !== 'ALL') exportParams.set('action', actionFilter);
      if (userEmailFilter !== 'ALL') exportParams.set('userEmail', userEmailFilter);
      if (dateFrom) exportParams.set('dateFrom', dateFrom);
      if (dateTo) exportParams.set('dateTo', dateTo);
      exportParams.set('limit', '200');
      exportParams.set('offset', '0');

      const res = await fetch(`/api/admin/activity-logs?${exportParams.toString()}`, { cache: 'no-store' });
      const json = (await res.json()) as ActivityLogResponse;
      const exportRows = (json.logs ?? logs).map((item, idx) => ({
        No: idx + 1,
        'Waktu (WIB)': formatDateTimeWib(item.created_at),
        'Nama Pengguna': item.user_name || '-',
        Email: item.user_email || '-',
        Role: item.user_role || '-',
        'Kode Satker': item.kode_satker || '-',
        Modul: MODULE_META[item.module]?.label || item.module,
        Aksi: ACTION_META[item.action]?.label || item.action,
        'ID Entitas': item.entity_id || '-',
        'Uraian Aktivitas': item.description,
        'IP Address': item.ip_address || '-',
        'User Agent': item.user_agent || '-',
      }));

      const sheet = XLSX.utils.json_to_sheet(exportRows);
      sheet['!cols'] = [
        { wch: 5 },
        { wch: 22 },
        { wch: 24 },
        { wch: 26 },
        { wch: 18 },
        { wch: 14 },
        { wch: 18 },
        { wch: 16 },
        { wch: 14 },
        { wch: 55 },
        { wch: 16 },
        { wch: 40 },
      ];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, 'Log Aktivitas');
      const stamp = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(workbook, `log-aktivitas-smart-dikti-${stamp}.xlsx`);
    } catch (err) {
      console.error('Gagal mengekspor log aktivitas:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section id="activity-logs" className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Total Aktivitas
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">
            {nf.format(summary.totalAll)}
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Seluruh jejak aktivitas tersimpan
          </p>
        </div>

        <div className="rounded-3xl border border-sky-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Aktivitas Hari Ini
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-100 bg-sky-50 text-sky-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">
            {nf.format(summary.totalToday)}
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Tercatat sejak pukul 00:00 WIB
          </p>
        </div>

        <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              User Aktif Hari Ini
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600">
              <UserCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">
            {nf.format(summary.activeUsersToday)}
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Pengguna unik beraktivitas hari ini
          </p>
        </div>

        <div className="rounded-3xl border border-amber-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Aktivitas Perubahan Data
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-100 bg-amber-50 text-amber-600">
              <FileEdit className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">
            {nf.format(summary.totalMutations)}
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Tambah, ubah, hapus, upload, & approval
          </p>
        </div>
      </div>

      {/* Filter & Toolbar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Monitoring Log Aktivitas Pengguna
            </h2>
            <p className="text-xs text-slate-500">
              Pantau aktivitas login, perubahan data aset, BMN, permasalahan, lampiran, cetak KIB, dan manajemen user.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              disabled={isLoading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Segarkan
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            )}
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExporting || total === 0}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {isExporting ? 'Mengekspor...' : 'Ekspor Excel'}
            </button>
          </div>
        </div>

        {/* Filter Inputs */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama, email, deskripsi, satker, IP..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs font-medium text-slate-800 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
            />
          </div>

          <div className="relative">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select
              value={userEmailFilter}
              onChange={(e) => {
                setUserEmailFilter(e.target.value);
                setPage(0);
              }}
              aria-label="Filter Pengguna"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-8 pr-3 text-xs font-semibold text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white"
            >
              <option value="ALL">Semua Pengguna</option>
              {userOptions.map((u) => (
                <option key={u.email} value={u.email}>
                  {u.name ? `${u.name} (${u.email})` : u.email}
                </option>
              ))}
            </select>
          </div>

          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(0);
            }}
            aria-label="Filter Modul"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white"
          >
            {MODULE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(0);
            }}
            aria-label="Filter Aksi"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(0);
                }}
                title="Dari Tanggal"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-7 pr-1.5 text-[11px] font-semibold text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white"
              />
            </div>
            <span className="text-[11px] font-bold text-slate-400">–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(0);
              }}
              title="Sampai Tanggal"
              className="w-full flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-2 py-2 text-[11px] font-semibold text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Activity Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Waktu (WIB)</th>
                <th className="px-4 py-3.5">Pengguna</th>
                <th className="px-4 py-3.5">Modul</th>
                <th className="px-4 py-3.5">Aksi</th>
                <th className="px-4 py-3.5">Uraian Aktivitas</th>
                <th className="px-4 py-3.5">IP Address</th>
                <th className="px-4 py-3.5 text-center">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading && logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2 font-semibold">
                      <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
                      Memuat log aktivitas...
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="mx-auto max-w-sm space-y-1.5">
                      <Activity className="mx-auto h-8 w-8 text-slate-300" />
                      <p className="text-sm font-bold text-slate-700">Belum ada catatan aktivitas</p>
                      <p className="text-xs text-slate-500">
                        Aktivitas pengguna akan tercatat otomatis saat user login, mengelola aset, BMN, permasalahan, atau mencetak KIB.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map((item) => {
                  const modMeta = MODULE_META[item.module] ?? {
                    label: item.module,
                    className: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  const actMeta = ACTION_META[item.action] ?? {
                    label: item.action,
                    className: 'bg-slate-100 text-slate-700 border-slate-200',
                  };

                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-sky-50/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[11px] font-semibold text-slate-600">
                        {formatDateTimeWib(item.created_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900">
                          {item.user_name || 'Sistem / Anonim'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {item.user_email || '-'}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {item.user_role && (
                            <span className="inline-flex rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                              {item.user_role}
                            </span>
                          )}
                          {item.kode_satker && (
                            <span className="inline-flex rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
                              Satker {item.kode_satker}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${modMeta.className}`}
                        >
                          {modMeta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${actMeta.className}`}
                        >
                          {actMeta.label}
                        </span>
                      </td>
                      <td className="max-w-md px-4 py-3.5">
                        <p className="font-medium text-slate-800 leading-snug">
                          {item.description}
                        </p>
                        {item.entity_id && (
                          <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
                            ID: {item.entity_id}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold text-slate-600">
                          <Globe className="h-3 w-3 text-slate-400" />
                          {item.ip_address || '-'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(item)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span>
              Menampilkan <strong className="text-slate-900">{nf.format(startRow)}–{nf.format(endRow)}</strong> dari{' '}
              <strong className="text-slate-900">{nf.format(total)}</strong> aktivitas
            </span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(0);
              }}
              aria-label="Jumlah baris per halaman"
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value={25}>25 / hal</option>
              <option value={50}>50 / hal</option>
              <option value={100}>100 / hal</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0 || isLoading}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Sebelumnya
            </button>
            <span className="px-2 text-xs font-bold text-slate-600">
              Hal {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page + 1 >= totalPages || isLoading}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Detail Log Aktivitas #{selectedLog.id}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-500">
                    {formatDateTimeWib(selectedLog.created_at)} WIB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                aria-label="Tutup detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-4 overflow-y-auto p-6 text-xs">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Uraian Aktivitas
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">{selectedLog.description}</p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-400">Pengguna</div>
                  <div className="mt-1 font-bold text-slate-900">{selectedLog.user_name || '-'}</div>
                  <div className="text-[11px] text-slate-500">{selectedLog.user_email || '-'}</div>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-400">Role & Satker</div>
                  <div className="mt-1 font-bold text-slate-900">{selectedLog.user_role || '-'}</div>
                  <div className="text-[11px] text-slate-500">
                    Kode Satker: {selectedLog.kode_satker || '-'}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-400">Modul & Aksi</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                      {MODULE_META[selectedLog.module]?.label || selectedLog.module}
                    </span>
                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                      {ACTION_META[selectedLog.action]?.label || selectedLog.action}
                    </span>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-400">ID Entitas & IP Address</div>
                  <div className="mt-1 font-mono font-bold text-slate-900">
                    ID: {selectedLog.entity_id || '-'}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    IP: {selectedLog.ip_address || '-'}
                  </div>
                </div>
              </div>

              {selectedLog.user_agent && (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                    <Monitor className="h-3.5 w-3.5" />
                    Perangkat / User Agent
                  </div>
                  <p className="mt-1 break-all font-mono text-[11px] text-slate-600">
                    {selectedLog.user_agent}
                  </p>
                </div>
              )}

              <div>
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Metadata Detail (JSON)
                </div>
                <pre className="max-h-56 overflow-auto rounded-2xl bg-slate-900 p-4 font-mono text-[11px] text-emerald-300">
                  {selectedLog.metadata
                    ? JSON.stringify(selectedLog.metadata, null, 2)
                    : 'Tidak ada metadata tambahan.'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
