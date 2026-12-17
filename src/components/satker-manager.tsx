'use client';

import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Satker, UserProfile } from '@/lib/types';
import { extract6DigitKodeSatker, getCanonicalSatkerName } from '@/lib/satker-utils';

const nf = new Intl.NumberFormat('id-ID');

type FetchState = {
  tick: number;
  items: Satker[];
  users: UserProfile[];
  error: string | null;
};

type SatkerDraft = {
  id?: number;
  kode_satker: string;
  nama_satker: string;
  unit_utama: string;
};

type PasswordModalState = {
  satker: Satker;
  accounts: UserProfile[];
  selectedUserId: string;
  newPassword: string;
  confirmPassword: string;
  showPassword: boolean;
};

function findUsersForSatker(satker: Satker, users: UserProfile[]): UserProfile[] {
  const targetCode6 = extract6DigitKodeSatker(satker.kode_satker);
  const targetCodeRaw = satker.kode_satker.trim();
  const targetNameCanon = getCanonicalSatkerName(satker.nama_satker).toLowerCase();

  return users.filter((u) => {
    const uCode6 = extract6DigitKodeSatker(u.kode_satker || u.university_name || u.satuan_kerja);
    if (targetCode6 && uCode6 && uCode6 === targetCode6) return true;
    if (targetCodeRaw && u.kode_satker && u.kode_satker.trim() === targetCodeRaw) return true;
    if (targetNameCanon) {
      const uNameCanon = getCanonicalSatkerName(u.university_name || u.campus_name || u.satuan_kerja).toLowerCase();
      if (uNameCanon && uNameCanon === targetNameCanon) return true;
    }
    return false;
  });
}

export function SatkerManager() {
  const [refreshTick, setRefreshTick] = useState(1);
  const [fetchState, setFetchState] = useState<FetchState>({
    tick: 0,
    items: [],
    users: [],
    error: null,
  });

  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(20);

  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<SatkerDraft>({
    kode_satker: '',
    nama_satker: '',
    unit_utama: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [passwordModal, setPasswordModal] = useState<PasswordModalState | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/satker', { cache: 'no-store' }).then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Gagal memuat data Satuan Kerja.');
        return Array.isArray(json.data) ? (json.data as Satker[]) : [];
      }),
      fetch('/api/admin/users', { cache: 'no-store' })
        .then(async (res) => {
          if (!res.ok) return [] as UserProfile[];
          const json = await res.json().catch(() => ({}));
          return Array.isArray(json.users) ? (json.users as UserProfile[]) : [];
        })
        .catch(() => [] as UserProfile[]),
    ])
      .then(([items, users]) => {
        if (!active) return;
        setFetchState({ tick: refreshTick, items, users, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setFetchState((prev) => ({
          tick: refreshTick,
          items: prev.items,
          users: prev.users,
          error: err instanceof Error ? err.message : 'Gagal memuat data Satuan Kerja.',
        }));
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  const isLoading = fetchState.tick !== refreshTick;
  const satkers = fetchState.items;
  const allUsers = fetchState.users;

  const satkerUsersMap = useMemo(() => {
    const map = new Map<string, UserProfile[]>();
    satkers.forEach((s) => {
      map.set(s.kode_satker, findUsersForSatker(s, allUsers));
    });
    return map;
  }, [satkers, allUsers]);

  const unitUtamaOptions = useMemo(() => {
    const set = new Set<string>();
    satkers.forEach((s) => {
      if (s.unit_utama?.trim()) set.add(s.unit_utama.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [satkers]);

  const filteredSatkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return satkers.filter((s) => {
      if (unitFilter !== 'ALL' && (s.unit_utama || '') !== unitFilter) return false;
      if (!q) return true;
      return (
        s.kode_satker.toLowerCase().includes(q) ||
        s.nama_satker.toLowerCase().includes(q) ||
        (s.unit_utama || '').toLowerCase().includes(q)
      );
    });
  }, [satkers, search, unitFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSatkers.length / limit));
  const safePage = Math.min(page, totalPages - 1);
  const paginatedSatkers = useMemo(
    () => filteredSatkers.slice(safePage * limit, (safePage + 1) * limit),
    [filteredSatkers, safePage, limit]
  );

  const openCreateModal = () => {
    setFeedback(null);
    setDraft({ kode_satker: '', nama_satker: '', unit_utama: '' });
    setModalOpen(true);
  };

  const openEditModal = (item: Satker) => {
    setFeedback(null);
    setDraft({
      id: item.id,
      kode_satker: item.kode_satker,
      nama_satker: item.nama_satker,
      unit_utama: item.unit_utama ?? '',
    });
    setModalOpen(true);
  };

  const openPasswordModal = (satker: Satker, accounts: UserProfile[]) => {
    if (accounts.length === 0) return;
    setPasswordError(null);
    setFeedback(null);
    setPasswordModal({
      satker,
      accounts,
      selectedUserId: accounts[0].id,
      newPassword: '',
      confirmPassword: '',
      showPassword: false,
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      const isEdit = Boolean(draft.id && draft.id > 0);
      const res = await fetch('/api/satker', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: draft.id,
          kode_satker: draft.kode_satker.trim(),
          nama_satker: draft.nama_satker.trim(),
          unit_utama: draft.unit_utama.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Gagal menyimpan data Satuan Kerja.');
      }
      setModalOpen(false);
      setFeedback({
        type: 'success',
        text: json.message || (isEdit ? 'Satuan Kerja diperbarui.' : 'Satuan Kerja ditambahkan.'),
      });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!passwordModal) return;
    setPasswordError(null);

    if (passwordModal.newPassword !== passwordModal.confirmPassword) {
      setPasswordError('Konfirmasi password tidak sama dengan password baru.');
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await fetch('/api/satker/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: passwordModal.selectedUserId,
          kodeSatker: passwordModal.satker.kode_satker,
          namaSatker: passwordModal.satker.nama_satker,
          newPassword: passwordModal.newPassword,
          confirmPassword: passwordModal.confirmPassword,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Gagal mengubah password akun Satker.');
      }
      setPasswordModal(null);
      setFeedback({
        type: 'success',
        text: json.message || 'Password akun Satuan Kerja berhasil diperbarui.',
      });
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Gagal mengubah password.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDelete = async (item: Satker) => {
    if (!item.id) return;
    if (!window.confirm(`Hapus Satuan Kerja [${item.kode_satker}] ${item.nama_satker}?`)) return;
    setDeletingId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/satker?id=${item.id}`, { method: 'DELETE' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus Satuan Kerja.');
      setFeedback({ type: 'success', text: json.message || 'Satuan Kerja berhasil dihapus.' });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus Satuan Kerja.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section id="satker" className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-sky-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Total Satuan Kerja
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-100 bg-sky-50 text-sky-600">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{nf.format(satkers.length)}</div>
          <p className="mt-1 text-xs font-medium text-slate-500">Satker terdaftar di PostgreSQL</p>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Unit Utama
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <Layers className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{nf.format(unitUtamaOptions.length)}</div>
          <p className="mt-1 text-xs font-medium text-slate-500">Kelompok Eselon I / Unit Utama</p>
        </div>

        <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Hasil Filter
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600">
              <Search className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{nf.format(filteredSatkers.length)}</div>
          <p className="mt-1 text-xs font-medium text-slate-500">Satuan Kerja sesuai pencarian</p>
        </div>
      </div>

      {/* Feedback Banner */}
      {(feedback || fetchState.error) && (
        <div
          className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-bold ${
            feedback?.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{feedback?.text || fetchState.error}</span>
          {feedback && (
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="cursor-pointer rounded-full p-1 hover:bg-black/5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Toolbar & Filters */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Daftar Master Satuan Kerja</h2>
            <p className="text-xs text-slate-500">
              Kelola Kode Satker, Nama Satuan Kerja, Unit Utama, serta reset password akun Satker.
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
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#165DFF] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Tambah Satuan Kerja
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Cari Kode Satker, Nama Satuan Kerja, atau Unit Utama..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs font-medium text-slate-800 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
            />
          </div>

          <select
            value={unitFilter}
            onChange={(e) => {
              setUnitFilter(e.target.value);
              setPage(0);
            }}
            aria-label="Filter Unit Utama"
            className="w-full md:w-72 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-sky-400 focus:bg-white"
          >
            <option value="ALL">Semua Unit Utama ({unitUtamaOptions.length})</option>
            {unitUtamaOptions.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          {(search || unitFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setUnitFilter('ALL');
                setPage(0);
              }}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <th className="w-14 px-4 py-3.5 text-center">No</th>
                <th className="w-36 px-4 py-3.5">Kode Satker</th>
                <th className="px-4 py-3.5">Nama Satuan Kerja</th>
                <th className="px-4 py-3.5">Unit Utama</th>
                <th className="w-48 px-4 py-3.5 text-center">Ubah Password</th>
                <th className="w-28 px-4 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading && satkers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2 font-semibold">
                      <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
                      Memuat daftar Satuan Kerja...
                    </div>
                  </td>
                </tr>
              ) : paginatedSatkers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500 font-medium">
                    Tidak ada data Satuan Kerja yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                paginatedSatkers.map((item, index) => {
                  const accounts = satkerUsersMap.get(item.kode_satker) ?? [];
                  return (
                    <tr key={item.id ?? item.kode_satker} className="transition hover:bg-sky-50/40">
                      <td className="px-4 py-3 text-center font-semibold text-slate-500">
                        {safePage * limit + index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-mono text-xs font-extrabold text-sky-700">
                          {item.kode_satker}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">{item.nama_satker}</td>
                      <td className="px-4 py-3 text-slate-600 font-medium">
                        {item.unit_utama || <span className="text-slate-400 italic">-</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {accounts.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPasswordModal(item, accounts)}
                            title={accounts.map((a) => `${a.full_name} (${a.email})`).join(', ')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                            Ubah Password
                            <span className="rounded-full bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                              {accounts.length}
                            </span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                            Belum ada akun
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Edit Satuan Kerja"
                            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            disabled={deletingId === item.id}
                            title="Hapus Satuan Kerja"
                            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-white text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span>
              Menampilkan{' '}
              <strong className="text-slate-900">
                {filteredSatkers.length === 0 ? 0 : safePage * limit + 1}–
                {Math.min((safePage + 1) * limit, filteredSatkers.length)}
              </strong>{' '}
              dari <strong className="text-slate-900">{nf.format(filteredSatkers.length)}</strong> Satker
            </span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(0);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value={20}>20 / hal</option>
              <option value={50}>50 / hal</option>
              <option value={100}>100 / hal</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Sebelumnya
            </button>
            <span className="px-2 text-xs font-bold text-slate-600">
              Hal {safePage + 1} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={safePage + 1 >= totalPages}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Create/Edit Satker Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-extrabold text-slate-900">
                {draft.id ? 'Edit Satuan Kerja' : 'Tambah Satuan Kerja Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                Kode Satker <span className="text-rose-500">*</span>
                <input
                  type="text"
                  required
                  value={draft.kode_satker}
                  onChange={(e) => setDraft((prev) => ({ ...prev, kode_satker: e.target.value }))}
                  placeholder="Contoh: 693318"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-900 outline-none focus:border-[#165DFF]"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                Nama Satuan Kerja <span className="text-rose-500">*</span>
                <input
                  type="text"
                  required
                  value={draft.nama_satker}
                  onChange={(e) => setDraft((prev) => ({ ...prev, nama_satker: e.target.value }))}
                  placeholder="Contoh: UNIVERSITAS INDONESIA"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-[#165DFF]"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                Unit Utama
                <input
                  type="text"
                  list="unit-utama-options"
                  value={draft.unit_utama}
                  onChange={(e) => setDraft((prev) => ({ ...prev, unit_utama: e.target.value }))}
                  placeholder="Contoh: DIREKTORAT JENDERAL PENDIDIKAN TINGGI"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-[#165DFF]"
                />
                <datalist id="unit-utama-options">
                  {unitUtamaOptions.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="cursor-pointer rounded-xl bg-[#165DFF] px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSaving ? 'Menyimpan...' : draft.id ? 'Simpan Perubahan' : 'Tambah Satker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Satker Account Password Modal */}
      {passwordModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setPasswordModal(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Ubah Password Akun Satker</h3>
                  <p className="text-[11px] font-medium text-slate-500">
                    [{passwordModal.satker.kode_satker}] {passwordModal.satker.nama_satker}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModal(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4 p-6">
              {passwordError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                  {passwordError}
                </div>
              )}

              {passwordModal.accounts.length === 1 ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Akun Terdaftar
                  </div>
                  <div className="mt-1 font-extrabold text-slate-900">
                    {passwordModal.accounts[0].full_name}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {passwordModal.accounts[0].email} • {passwordModal.accounts[0].role_name}
                  </div>
                </div>
              ) : (
                <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                  Pilih Akun User ({passwordModal.accounts.length} akun terdaftar)
                  <select
                    value={passwordModal.selectedUserId}
                    onChange={(e) =>
                      setPasswordModal((prev) =>
                        prev ? { ...prev, selectedUserId: e.target.value } : null
                      )
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-[#165DFF]"
                  >
                    {passwordModal.accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.full_name} ({acc.email}) — {acc.role_name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                Password Baru <span className="text-rose-500">*</span>
                <div className="relative">
                  <input
                    type={passwordModal.showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={passwordModal.newPassword}
                    onChange={(e) =>
                      setPasswordModal((prev) =>
                        prev ? { ...prev, newPassword: e.target.value } : null
                      )
                    }
                    placeholder="Minimal 8 karakter (huruf besar, kecil, & angka)"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-xs font-semibold text-slate-900 outline-none focus:border-[#165DFF]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPasswordModal((prev) =>
                        prev ? { ...prev, showPassword: !prev.showPassword } : null
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                    aria-label="Tampilkan password"
                  >
                    {passwordModal.showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </label>

              <label className="grid gap-1.5 text-xs font-bold text-slate-700">
                Konfirmasi Password Baru <span className="text-rose-500">*</span>
                <input
                  type={passwordModal.showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={passwordModal.confirmPassword}
                  onChange={(e) =>
                    setPasswordModal((prev) =>
                      prev ? { ...prev, confirmPassword: e.target.value } : null
                    )
                  }
                  placeholder="Ketik ulang password baru"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-[#165DFF]"
                />
              </label>

              <p className="text-[11px] font-medium text-slate-500">
                Syarat keamanan: minimal 8 karakter, mengandung minimal 1 huruf besar (A–Z), 1 huruf kecil (a–z), dan 1 angka (0–9).
              </p>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setPasswordModal(null)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="cursor-pointer rounded-xl bg-amber-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-700 disabled:opacity-50"
                >
                  {isSavingPassword ? 'Menyimpan...' : 'Simpan Password Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
