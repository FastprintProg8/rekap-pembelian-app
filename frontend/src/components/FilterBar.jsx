import React from 'react';
import { Search, Filter, X, Calendar } from 'lucide-react';

export default function FilterBar({
  search, setSearch,
  kategori, setKategori,
  peruntukan, setPeruntukan,
  startDate, setStartDate,
  endDate, setEndDate,
  masterPeruntukan = [],
  onReset
}) {
  const hasFilter = search || kategori || peruntukan || startDate || endDate;

  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm mb-6 flex flex-wrap gap-3 items-center justify-between">
      <div className="flex flex-1 min-w-[240px] items-center relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Cari toko, barang, nomor pesanan..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-2.5 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Filter Tipe Transaksi */}
        <select
          value={kategori}
          onChange={e => setKategori(e.target.value)}
          className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 cursor-pointer"
        >
          <option value="">Semua Tipe Transaksi</option>
          <option value="barang">📦 Pembelian Barang</option>
          <option value="gaji">💼 Gaji / Upah Karyawan</option>
        </select>

        {/* Filter Peruntukan */}
        <select
          value={peruntukan}
          onChange={e => setPeruntukan(e.target.value)}
          className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 cursor-pointer"
        >
          <option value="">Semua Peruntukan</option>
          {masterPeruntukan.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        {/* Filter Tanggal Fleksibel (1 Tanggal atau Rentang Periode) */}
        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-teal-500/20 focus-within:border-teal-600 transition">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <div className="flex items-center gap-1">
            <input
              type="date"
              title="Dari Tanggal (isi ini saja untuk filter 1 tanggal)"
              value={startDate || ''}
              onChange={e => setStartDate(e.target.value)}
              className="text-xs bg-transparent border-none p-0 focus:outline-none text-slate-700 cursor-pointer"
            />
            <span className="text-[11px] text-slate-400 font-medium px-0.5">s/d</span>
            <input
              type="date"
              title="Sampai Tanggal (kosongkan jika hanya 1 tanggal)"
              min={startDate || undefined}
              value={endDate || ''}
              onChange={e => setEndDate(e.target.value)}
              className="text-xs bg-transparent border-none p-0 focus:outline-none text-slate-700 cursor-pointer"
            />
          </div>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => { setStartDate(''); setEndDate(''); }}
              className="text-slate-400 hover:text-slate-600 ml-0.5"
              title="Hapus filter tanggal"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {hasFilter && (
          <button
            onClick={onReset}
            className="text-xs text-rose-600 hover:text-rose-700 font-semibold px-2 py-2 hover:bg-rose-50 rounded-lg transition"
          >
            Reset Filter
          </button>
        )}
      </div>
    </div>
  );
}
