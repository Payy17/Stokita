"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Clock, Plus, Search } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { NO_EXPIRY_DAYS } from "@/lib/wib";

export interface DashboardBatchRow {
  id: string;
  productName: string;
  category: string;
  batchCode: string;
  qty: number;
  unit: string;
  daysLeft: number;
  basePrice: number;
  promoPrice: number;
  discountPct: number;
  statusLabel: string;
}

export interface DashboardData {
  statusLabel: string | null;
  sessionText: string;
  savedValueRp: number;
  redeemedValueRp: number;
  projectedWriteOffAvoided: number;
  activeSavedSkuCount: number;
  activeSavedUnits: number;
  redemptionRatePct: number;
  pickedUpCount: number;
  totalClaimsCount: number;
  pendingBossCount: number;
  rows: DashboardBatchRow[];
}

export function DashboardClient({ data }: { data: DashboardData }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filteredRows = useMemo(() => {
    return data.rows.filter((row) => {
      if (statusFilter !== "ALL" && row.statusLabel !== statusFilter) return false;
      if (query.trim()) {
        const needle = query.trim().toLowerCase();
        return (
          row.productName.toLowerCase().includes(needle) ||
          row.batchCode.toLowerCase().includes(needle) ||
          row.category.toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }, [data.rows, query, statusFilter]);

  const urgentList = useMemo(
    () => data.rows.filter((row) => row.daysLeft < NO_EXPIRY_DAYS && row.daysLeft <= 7).slice(0, 5),
    [data.rows]
  );

  const lowStockList = useMemo(
    () => [...data.rows].sort((a, b) => a.qty - b.qty).slice(0, 5),
    [data.rows]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
            Ringkasan Operasional
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11221a] tracking-tight mt-0.5">
            Dampak Bisnis &amp; Stok Harian
          </h1>
          <p className="text-sm text-[#55665e] mt-1">{data.sessionText}</p>
        </div>
        <Link
          href="/inventory"
          className="pos-btn-primary px-5 inline-flex items-center justify-center gap-2 text-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="pos-card-teal p-5 flex flex-col justify-between">
          <p className="text-xs font-semibold text-[#fcfbf9]/80">Nilai Stok Terselamatkan</p>
          <p className="text-2xl sm:text-[26px] font-extrabold mt-2 tabular-nums leading-tight">
            {formatRupiah(data.savedValueRp)}
          </p>
          <p className="text-xs text-[#fcfbf9]/75 mt-2 tabular-nums">
            Ditebus: {formatRupiah(data.redeemedValueRp)} · Proyeksi: {formatRupiah(data.projectedWriteOffAvoided)}
          </p>
        </div>

        <div className="pos-card p-5 flex flex-col justify-between">
          <p className="text-xs font-semibold text-[#55665e]">SKU Aktif Diselamatkan</p>
          <p className="text-3xl font-extrabold text-[#11221a] mt-2 tabular-nums">
            {data.activeSavedSkuCount} <span className="text-base font-bold text-[#55665e]">SKU</span>
          </p>
          <p className="text-xs text-[#066839] font-semibold mt-2 tabular-nums">
            {data.activeSavedUnits} unit siap diklaim di etalase
          </p>
        </div>

        <div className="pos-card p-5 flex flex-col justify-between">
          <p className="text-xs font-semibold text-[#55665e]">Rasio Penebusan Kasir</p>
          <p className="text-3xl font-extrabold text-[#11221a] mt-2 tabular-nums">
            {data.redemptionRatePct}%
          </p>
          <p className="text-xs text-[#55665e] mt-2 tabular-nums">
            {data.pickedUpCount} ditebus dari {data.totalClaimsCount} klaim aktif/selesai
          </p>
        </div>

        <Link
          href="/approvals"
          className="pos-card lift p-5 flex flex-col justify-between group hover:border-[#066839]"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#55665e]">Antrean Persetujuan Bos</p>
            <ArrowUpRight className="w-4 h-4 text-[#066839] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <p
            className={`text-3xl font-extrabold mt-2 tabular-nums ${
              data.pendingBossCount > 0 ? "text-[#b85d34]" : "text-[#11221a]"
            }`}
          >
            {data.pendingBossCount}
          </p>
          <p className="text-xs text-[#55665e] mt-2">
            {data.pendingBossCount > 0
              ? "Menunggu keputusan bos · Buka Approvals"
              : "Tidak ada antrean · Buka Approvals"}
          </p>
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-8 pos-card overflow-hidden min-w-0">
          <div className="p-4 border-b border-[#dce3de] flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#55665e] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama produk atau kode batch..."
                className="pos-input w-full pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter status"
              className="pos-input px-3 text-sm font-medium sm:w-48"
            >
              <option value="ALL">Semua status</option>
              <option value="Hari terakhir">Hari terakhir</option>
              <option value="Mendesak">Mendesak</option>
              <option value="Segera habiskan">Segera habiskan</option>
              <option value="Mulai promo">Mulai promo</option>
              <option value="Overstock">Overstock</option>
              <option value="Normal">Normal</option>
            </select>
          </div>

          {filteredRows.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#55665e]">
              Tidak ada produk yang cocok dengan pencarian atau filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f0f3f0] text-[#55665e] text-xs font-bold border-b border-[#dce3de]">
                  <tr>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Masa Simpan</th>
                    <th className="px-4 py-3 text-right">Harga Normal</th>
                    <th className="px-4 py-3 text-right">Harga Akhir</th>
                    <th className="px-4 py-3 text-right">Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8ede9]">
                  {filteredRows.map((row) => {
                    const isNoExpiry = row.daysLeft >= NO_EXPIRY_DAYS;
                    const urgent = !isNoExpiry && row.daysLeft <= 3;
                    return (
                      <tr key={row.id} className="hover:bg-[#f0f3f0]">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#11221a]">{row.productName}</p>
                          <p className="text-xs text-[#55665e]">
                            {row.batchCode} · {row.category}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block px-2.5 py-1 rounded text-xs font-bold ${
                              !isNoExpiry && row.daysLeft === 0
                                ? "bg-[#fce8e6] text-[#b3261e]"
                                : urgent
                                  ? "bg-[#f8ecd6] text-[#11221a]"
                                  : row.discountPct > 0
                                    ? "bg-[#e6f2ec] text-[#066839]"
                                    : "bg-[#f5f3ee] text-[#55665e]"
                            }`}
                          >
                            {row.statusLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-semibold">
                          {isNoExpiry ? "Non-Pangan" : `${row.daysLeft} hari`}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-[#55665e]">
                          {row.discountPct > 0 ? (
                            <span className="line-through">{formatRupiah(row.basePrice)}</span>
                          ) : (
                            formatRupiah(row.basePrice)
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-extrabold text-[#066839]">
                          {formatRupiah(row.promoPrice)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-semibold">
                          {row.qty} {row.unit}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="xl:col-span-4 space-y-4">
          <section className="pos-card p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[#11221a] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#b3261e]" />
              Prioritas Jual Cepat
            </h2>
            {urgentList.length === 0 ? (
              <p className="text-xs text-[#55665e]">Tidak ada batch mendekati kedaluwarsa (&le; 7 hari).</p>
            ) : (
              <div className="divide-y divide-[#e8ede9]">
                {urgentList.map((row) => (
                  <div key={row.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#11221a] truncate">{row.productName}</p>
                      <p className="text-[11px] text-[#55665e]">{row.batchCode}</p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#b3261e] bg-[#fce8e6] px-2 py-0.5 rounded tabular-nums">
                      {row.daysLeft === 0 ? "Hari ini" : `${row.daysLeft} hari`}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Link
              href="/agent"
              className="pos-btn-outline w-full px-3 flex items-center justify-center text-xs"
            >
              Kelola Aturan Diskon
            </Link>
          </section>

          <section className="pos-card p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[#11221a] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#066839]" />
              Stok Menipis
            </h2>
            <div className="divide-y divide-[#e8ede9]">
              {lowStockList.map((row) => (
                <div key={row.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#11221a] truncate">{row.productName}</p>
                    <p className="text-[11px] text-[#55665e]">{row.category}</p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-[#066839] tabular-nums">
                    {row.qty} {row.unit}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
