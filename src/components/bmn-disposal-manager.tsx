'use client';

import { useEffect, useMemo, useState } from 'react';
import { Archive, Plus } from 'lucide-react';
import { extract6DigitKodeSatker } from '@/lib/satker-utils';
import type { BmnDisposalProposal, UserRole } from '@/lib/types';
import { BmnDisposalStats } from '@/components/disposal/bmn-disposal-stats';
import { BmnDisposalFilter } from '@/components/disposal/bmn-disposal-filter';
import { BmnDisposalTable } from '@/components/disposal/bmn-disposal-table';
import { BmnDisposalDetailModal } from '@/components/disposal/bmn-disposal-detail-modal';
import { BmnDisposalFormModal } from '@/components/disposal/bmn-disposal-form-modal';

const formatRupiah = (num: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
};

type BmnDisposalManagerProps = {
  currentRole: UserRole;
  universityName?: string | null;
  kodeSatker?: string | null;
};

export function BmnDisposalManager({
  currentRole,
  universityName,
  kodeSatker,
}: BmnDisposalManagerProps) {
  const isOperator = currentRole === 'Operator Kampus';

  const [proposals, setProposals] = useState<BmnDisposalProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSatkerFilter, setSelectedSatkerFilter] = useState('');
  const [selectedYearFilter, setSelectedYearFilter] = useState('all');
  const [selectedMonthFilter, setSelectedMonthFilter] = useState('all');

  // Form Modal & Detail Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<BmnDisposalProposal | null>(null);

  async function fetchProposals() {
    setLoading(true);
    try {
      const res = await fetch('/api/disposals');
      if (res.ok) {
        const json = await res.json();
        setProposals(json.proposals || []);
      }
    } catch (err) {
      console.error('Gagal memuat usulan eliminasi BMN:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProposals();
  }, []);

  async function handleUpdateStatus(id: number, status: string, statusNote?: string) {
    try {
      const res = await fetch('/api/disposals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, catatan: statusNote }),
      });
      if (res.ok) {
        fetchProposals();
        if (selectedProposal && selectedProposal.id === id) {
          setSelectedProposal((prev) =>
            prev ? { ...prev, status: status as any, catatan: statusNote ?? prev.catatan } : null
          );
        }
      }
    } catch (err) {
      console.error('Gagal memperbarui status usulan eliminasi:', err);
    }
  }

  async function handleDelete(id: number, noSurat: string) {
    if (!confirm(`Hapus usulan eliminasi BMN Nomor Surat: ${noSurat}?`)) return;
    try {
      const res = await fetch(`/api/disposals?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchProposals();
      }
    } catch (err) {
      console.error('Gagal menghapus usulan eliminasi:', err);
    }
  }

  const filteredProposals = useMemo(() => {
    return proposals.filter((item) => {
      const matchSearch =
        item.no_surat_permohonan.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.nama_satker.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.kode_satker.includes(searchTerm) ||
        Boolean(extract6DigitKodeSatker(item.kode_satker)?.includes(searchTerm)) ||
        (item.jenis_barang && item.jenis_barang.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchSatker = !selectedSatkerFilter || item.kode_satker === selectedSatkerFilter;

      const dateObj = item.created_at ? new Date(item.created_at) : null;
      const matchYear =
        selectedYearFilter === 'all' ||
        (dateObj && dateObj.getFullYear().toString() === selectedYearFilter);

      const matchMonth =
        selectedMonthFilter === 'all' ||
        (dateObj && (dateObj.getMonth() + 1).toString() === selectedMonthFilter);

      return matchSearch && matchSatker && matchYear && matchMonth;
    });
  }, [proposals, searchTerm, selectedSatkerFilter, selectedYearFilter, selectedMonthFilter]);

  // Total Calculations
  const totalUsulan = filteredProposals.length;
  const totalJumlahBarang = filteredProposals.reduce(
    (sum, item) => sum + (item.jumlah_barang || 0),
    0
  );
  const totalNilaiPerolehan = filteredProposals.reduce(
    (sum, item) => sum + (Number(item.nilai_perolehan) || 0),
    0
  );

  if (isFormOpen) {
    return (
      <BmnDisposalFormModal
        isOperator={isOperator}
        kodeSatker={kodeSatker}
        universityName={universityName}
        onClose={() => setIsFormOpen(false)}
        onSuccess={fetchProposals}
      />
    );
  }

  return (
    <div className="space-y-6" id="disposal-manager">
      {/* Header Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-black text-sky-700 mb-2">
            <Archive className="h-4 w-4" /> Manajemen BMN - Usulan Eliminasi
          </div>
          <h2 className="text-2xl font-black text-[#080C1A]">Eliminasi Barang Milik Negara</h2>
          <p className="mt-1 text-xs text-[#6A7686]">
            {isOperator
              ? `Pengajuan usulan eliminasi BMN untuk Satker ${universityName || ''} [${kodeSatker || ''}]`
              : 'Daftar usulan eliminasi BMN seluruh Satuan Kerja / Perguruan Tinggi'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsFormOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#165DFF] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-[#165DFF]/20 hover:bg-[#0E4BD9] transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Usulan Eliminasi Baru</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <BmnDisposalStats
        totalUsulan={totalUsulan}
        totalJumlahBarang={totalJumlahBarang}
        totalNilaiPerolehan={totalNilaiPerolehan}
        formatRupiah={formatRupiah}
      />

      {/* Filter & Search Bar */}
      <BmnDisposalFilter
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedYearFilter={selectedYearFilter}
        onYearChange={setSelectedYearFilter}
        selectedMonthFilter={selectedMonthFilter}
        onMonthChange={setSelectedMonthFilter}
        selectedSatkerFilter={selectedSatkerFilter}
        onSatkerChange={setSelectedSatkerFilter}
        isOperator={isOperator}
      />

      {/* Table Section */}
      <BmnDisposalTable
        loading={loading}
        proposals={filteredProposals}
        isOperator={isOperator}
        onSelectProposal={setSelectedProposal}
        onDelete={handleDelete}
        onUpdateStatus={handleUpdateStatus}
        formatRupiah={formatRupiah}
      />

      {/* Rincian Proposal Modal */}
      <BmnDisposalDetailModal
        selectedProposal={selectedProposal}
        onClose={() => setSelectedProposal(null)}
        formatRupiah={formatRupiah}
      />
    </div>
  );
}
