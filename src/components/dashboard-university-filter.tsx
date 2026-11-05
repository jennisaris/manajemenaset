'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Check, ChevronDown, Globe, Search, X } from 'lucide-react';
import { OFFICIAL_SATKER_LIST } from '@/lib/satker-data';
import type { Satker } from '@/lib/types';

type DashboardUniversityFilterProps = {
  value: string;
  onChange: (val: string) => void;
};

export function DashboardUniversityFilter({
  value,
  onChange,
}: DashboardUniversityFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sinkronisasi searchTerm dengan value jika value berubah dari luar (misal dari Slicer)
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm(value);
    }
  }, [value, isOpen]);

  // Filter satker berdasarkan kode atau nama yang diketik pengguna
  const filteredSatkers = useMemo(() => {
    if (!searchTerm.trim()) {
      return OFFICIAL_SATKER_LIST;
    }
    const q = searchTerm.toLowerCase().trim();
    return OFFICIAL_SATKER_LIST.filter(
      (s) =>
        s.kode_satker.includes(q) ||
        s.nama_satker.toLowerCase().includes(q) ||
        `[${s.kode_satker}] ${s.nama_satker}`.toLowerCase().includes(q)
    );
  }, [searchTerm]);

  const handleSelect = (satker: Satker | null) => {
    if (!satker) {
      onChange('');
      setSearchTerm('');
    } else {
      const formatted = `[${satker.kode_satker}] ${satker.nama_satker}`;
      onChange(formatted);
      setSearchTerm(formatted);
    }
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearchTerm('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const isSelected = (satker: Satker) => {
    if (!value) return false;
    const formatted = `[${satker.kode_satker}] ${satker.nama_satker}`;
    return (
      value === formatted ||
      value === satker.nama_satker ||
      value === satker.kode_satker
    );
  };

  return (
    <div ref={containerRef} className="relative w-full md:w-96 min-w-[280px]">
      <div
        className={`group flex items-center gap-2 rounded-2xl border bg-gray-50 px-3.5 py-2 text-sm transition-all duration-200 focus-within:border-primary focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/20 ${
          isOpen ? 'border-primary bg-white ring-2 ring-primary/20' : 'border-border'
        }`}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-400 group-focus-within:text-primary transition-colors" />
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (filteredSatkers.length > 0) {
                handleSelect(filteredSatkers[0]);
              } else if (!searchTerm.trim()) {
                handleSelect(null);
              }
            } else if (e.key === 'Escape') {
              setIsOpen(false);
            }
          }}
          placeholder="Ketik kode satker atau nama universitas..."
          className="w-full bg-transparent text-xs sm:text-sm font-medium text-foreground placeholder:text-slate-400 outline-none"
        />

        <div className="flex items-center gap-1 shrink-0">
          {(value || searchTerm) && (
            <button
              type="button"
              onClick={handleClear}
              title="Reset ke Semua Universitas"
              className="rounded-full p-1 text-slate-400 hover:bg-slate-200/80 hover:text-slate-700 transition"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="p-0.5 text-slate-400 hover:text-slate-600 transition"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180 text-primary' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-full sm:w-[420px] max-h-80 overflow-hidden rounded-2xl border border-border bg-white shadow-2xl z-50 flex flex-col animate-in fade-in zoom-in-95 duration-150">
          {/* Header count info */}
          <div className="border-b border-slate-100 bg-slate-50/80 px-3.5 py-2 text-[11px] font-semibold text-slate-500 flex items-center justify-between">
            <span>Daftar 153 Satuan Kerja Resmi</span>
            <span className="font-mono text-primary font-bold">
              {filteredSatkers.length} ditemukan
            </span>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 max-h-72">
            {/* Opsi Reset: Semua Universitas Global */}
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between transition hover:bg-sky-50 ${
                !value ? 'bg-sky-50/70 font-bold text-primary' : 'text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Globe className="h-4 w-4 shrink-0 text-primary" />
                <span className="font-semibold">Semua Universitas / LLDIKTI (Global)</span>
              </div>
              {!value && <Check className="h-4 w-4 shrink-0 text-primary" />}
            </button>

            {/* Opsi Hasil Pencarian Satker */}
            {filteredSatkers.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 font-medium">
                Satker dengan kata kunci <span className="font-bold text-slate-700">&quot;{searchTerm}&quot;</span> tidak ditemukan.
              </div>
            ) : (
              filteredSatkers.map((satker) => {
                const active = isSelected(satker);
                return (
                  <button
                    key={satker.kode_satker}
                    type="button"
                    onClick={() => handleSelect(satker)}
                    className={`w-full px-3.5 py-2.5 text-left text-xs transition flex items-center justify-between gap-2 hover:bg-slate-50 ${
                      active ? 'bg-blue-50/80 font-bold text-blue-900' : 'text-slate-700'
                    }`}
                  >
                    <div className="flex flex-col gap-0.5 truncate pr-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-block rounded-md bg-blue-100 px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-blue-700 shrink-0">
                          {satker.kode_satker}
                        </span>
                        <span className="truncate font-semibold text-slate-800">
                          {satker.nama_satker}
                        </span>
                      </div>
                      {satker.unit_utama && (
                        <span className="text-[10px] text-slate-400 truncate pl-0.5">
                          {satker.unit_utama}
                        </span>
                      )}
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
