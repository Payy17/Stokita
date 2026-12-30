"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Clock, Plus, Search } from "lucide-react";
import { formatRupiah } from "@/lib/format";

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
  writeOffAvoided: number;
  discountCount: number;
  expiringSoonCount: number;
  lowStockCount: number;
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
    () => data.rows.filter((row) => row.daysLeft <= 3).slice(0, 5),
    [data.rows]
  );

  const lowStockList = useMemo(
    () => [...data.rows].sort((a, b) => a.qty - b.qty).slice(0, 5),
    [data.rows]
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <div className="xl:col-span-8 space-y-5 min-w-0">
        <div>
          <h1 className="text-2xl font-extrabold text-[#17201f]">Ringkasan Stok &amp; Diskon</h1>
          <p className="text-sm text-[#566260] mt-0.5">{data.sessionText}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="pos-card-teal p-5">
            <p className="text-xs font-semibold text-white/85">Sedang Diskon</p>
            <p className="text-3xl font-extrabold mt-1 tabular-nums">{data.discountCount}</p>
            <p className="text-xs text-white/80 mt-2">
              Potensi selamat: {formatRupiah(data.writeOffAvoided)}
            </p>
          </div>

          <div className="pos-card p-5">
            <p className="text-xs font-semibold text-[#566260]">Berakhir 3 Hari Lagi</p>
            <p className="text-3xl font-extrabold text-[#17201f] mt-1 tabular-nums">
              {data.expiringSoonCount}
            </p>
            <p className="text-xs text-[#b3261e] font-semibold mt-2">Prioritas jual cepat</p>
          </div>

          <div className="pos-card p-5">
            <p className="text-xs font-semibold text-[#566260]">Stok Menipis</p>
            <p className="text-3xl font-extrabold text-[#17201f] mt-1 tabular-nums">
              {data.lowStockCount}
            </p>
            <p className="text-xs text-[#566260] mt-2">Batch &le; 14 unit</p>
          </div>
        </div>

        <section className="pos-card overflow-hidden">
          <div className="p-4 border-b border-[#dcdcd6] flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#566260] absolute left-3 top-1/2 -translate-y-1/2" />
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
              <option value="Normal">Normal</option>
            </select>
          </div>

          {filteredRows.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#566260]">
              Tidak ada produk yang cocok dengan pencarian atau filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f7f7f4] text-[#566260] text-xs font-bold border-b border-[#dcdcd6]">
                  <tr>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Sisa Hari</th>
                    <th className="px-4 py-3 text-right">Harga Normal</th>
                    <th className="px-4 py-3 text-right">Harga Akhir</th>
                    <th className="px-4 py-3 text-right">Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ecece8]">
                  {filteredRows.map((row) => {
                    const urgent = row.daysLeft <= 3;
                    return (
                      <tr key={row.id} className="hover:bg-[#f7f7f4]">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#17201f]">{row.productName}</p>
                          <p className="text-xs text-[#566260]">
                            {row.batchCode} · {row.category}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block px-2.5 py-1 rounded text-xs font-bold ${
                              row.daysLeft === 0
                                ? "bg-[#fce8e6] text-[#b3261e]"
                                : urgent
                                  ? "bg-[#fff4d6] text-[#17201f]"
                                  : row.discountPct > 0
                                    ? "bg-[#e3f1ef] text-[#0b6b66]"
                                    : "bg-[#f1f1ed] text-[#566260]"
                            }`}
                          >
                            {row.statusLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-semibold">
                          {row.daysLeft} hari
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-[#566260]">
                          {row.discountPct > 0 ? (
                            <span className="line-through">{formatRupiah(row.basePrice)}</span>
                          ) : (
                            formatRupiah(row.basePrice)
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums font-extrabold text-[#0b6b66]">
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
      </div>

      <aside className="xl:col-span-4 space-y-4">
        <Link
          href="/inventory"
          className="pos-btn-primary w-full px-4 flex items-center justify-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </Link>

        <section className="pos-card p-4 space-y-3">
          <h2 className="text-sm font-extrabold text-[#17201f] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#b3261e]" />
            Paling Mendesak
          </h2>
          {urgentList.length === 0 ? (
            <p className="text-xs text-[#566260]">Tidak ada batch mendesak saat ini.</p>
          ) : (
            <div className="divide-y divide-[#ecece8]">
              {urgentList.map((row) => (
                <div key={row.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#17201f] truncate">{row.productName}</p>
                    <p className="text-[11px] text-[#566260]">{row.batchCode}</p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-[#b3261e] bg-[#fce8e6] px-2 py-0.5 rounded">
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
          <h2 className="text-sm font-extrabold text-[#17201f] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#0b6b66]" />
            Stok Menipis
          </h2>
          <div className="divide-y divide-[#ecece8]">
            {lowStockList.map((row) => (
              <div key={row.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#17201f] truncate">{row.productName}</p>
                  <p className="text-[11px] text-[#566260]">{row.category}</p>
                </div>
                <span className="shrink-0 text-xs font-bold text-[#0b6b66] tabular-nums">
                  {row.qty} {row.unit}
                </span>
              </div>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}
