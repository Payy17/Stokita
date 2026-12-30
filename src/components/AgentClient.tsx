"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { CATEGORY_LABELS, formatRupiah } from "@/lib/format";
import type { Category } from "@prisma/client";

export interface AgentDraftItem {
  id: string;
  batchId: string;
  batchCode: string;
  productName: string;
  sku: string;
  category: Category;
  unit: string;
  selected: boolean;
  qty: number;
  originalPrice: number;
  discountPct: number;
  finalPrice: number;
  hppUnit: number;
  daysToExpiry: number;
  reason: string;
  writeOffAvoided: number;
  belowHpp: boolean;
}

export interface AgentInitialData {
  draftId: string;
  promoDate: string;
  status: string;
  lockKey: string;
  batchCount: number;
  items: AgentDraftItem[];
  summary: {
    writeOffAvoided: number;
    totalHppExposure: number;
    saveRate: number;
    hasBelowHpp: boolean;
  };
}

const SCAN_STEPS = [
  "Mengambil inventaris batch aktif dari gudang",
  "Mengevaluasi sisa umur simpan (zona WIB) dan risiko jual",
  "Menghitung rekomendasi diskon dan proyeksi penyelamatan HPP",
  "Menyiapkan draf promo siap ditinjau karyawan",
];

export function AgentClient({ initial }: { initial: AgentInitialData | null }) {
  const [data, setData] = useState<AgentInitialData | null>(initial);
  const [scanning, setScanning] = useState(false);
  const [activeStep, setActiveStep] = useState(initial ? SCAN_STEPS.length : -1);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  async function handleRunScan() {
    setError(null);
    setScanning(true);
    setActiveStep(0);

    const timer1 = setTimeout(() => setActiveStep(1), 650);
    const timer2 = setTimeout(() => setActiveStep(2), 1400);
    const timer3 = setTimeout(() => setActiveStep(3), 2200);

    try {
      const response = await fetch("/api/agent/scan", { method: "POST" });
      const payload = (await response.json()) as {
        error?: string;
        lockKey: string;
        batchCount: number;
        draft: { id: string; promoDate: string; status: string };
        items: AgentDraftItem[];
        summary: AgentInitialData["summary"];
      };

      if (!response.ok) {
        setError(payload.error || "Pindai harian gagal dijalankan.");
        return;
      }

      setActiveStep(SCAN_STEPS.length);
      setData({
        draftId: payload.draft.id,
        promoDate: payload.draft.promoDate,
        status: payload.draft.status,
        lockKey: payload.lockKey,
        batchCount: payload.batchCount,
        items: payload.items,
        summary: payload.summary,
      });
    } catch {
      setError("Koneksi ke server terputus.");
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setScanning(false);
    }
  }

  async function handleToggleSelect(item: AgentDraftItem) {
    if (!data || (data.status !== "DRAFT" && data.status !== "REVISION_REQUESTED")) return;
    setSavingId(item.id);
    const nextSelected = !item.selected;
    try {
      const response = await fetch(`/api/approvals/${data.draftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ id: item.id, selected: nextSelected }] }),
      });
      if (!response.ok) return;
      const payload = (await response.json()) as { summary: AgentInitialData["summary"] };
      setData((prev) =>
        prev
          ? {
              ...prev,
              summary: payload.summary,
              items: prev.items.map((row) =>
                row.id === item.id ? { ...row, selected: nextSelected } : row
              ),
            }
          : prev
      );
    } finally {
      setSavingId(null);
    }
  }

  const editable = data && (data.status === "DRAFT" || data.status === "REVISION_REQUESTED");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#064e3b]">Ruang Agen AI</h1>
          <p className="text-sm text-[#374151] mt-0.5">
            Pindai stok near-expiry dan dead stock harian untuk menyusun draf flash sale.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            disabled={scanning}
            onClick={handleRunScan}
            className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full clay-btn-primary text-sm font-bold disabled:opacity-75 cursor-pointer ${
              scanning ? "animate-pulse" : ""
            }`}
          >
            {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Jalankan Pindai Harian
          </motion.button>
          {data && (
            <Link
              href="/approvals"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full clay-pill-butter text-sm font-bold transition-transform hover:-translate-y-0.5"
            >
              Lanjut ke Approvals
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-[#ffedd5] text-sm font-semibold text-[#9a3412]">
          {error}
        </div>
      )}

      <section className="clay-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h2 className="font-extrabold text-[#064e3b]">1. Log Proses Pindai Bertahap</h2>
          {data && (
            <span className="font-mono text-xs clay-pill-mint px-3 py-1 rounded-full font-bold">
              {data.lockKey}
            </span>
          )}
        </div>
        <div className="relative">
          {SCAN_STEPS.map((label, index) => {
            const done = activeStep > index || activeStep === SCAN_STEPS.length;
            const current = scanning && activeStep === index;
            const isLast = index === SCAN_STEPS.length - 1;
            return (
              <div key={label} className="relative flex items-start gap-3.5 pb-4 last:pb-0">
                {!isLast && (
                  <span
                    className={`absolute left-[11px] top-6 bottom-0 w-0.5 rounded-full ${
                      done ? "bg-[#10b981]" : "bg-emerald-100"
                    }`}
                  />
                )}
                <div className="relative z-10 w-6 h-6 flex items-center justify-center shrink-0 rounded-full bg-white">
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-[#10b981]" />
                  ) : current ? (
                    <Loader2 className="w-5 h-5 text-[#059669] animate-spin" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border-2 border-emerald-200 bg-white" />
                  )}
                </div>
                <p className={`text-sm pt-0.5 ${done || current ? "text-[#064e3b] font-bold" : "text-[#6b7280]"}`}>
                  {label}
                </p>
              </div>
            );
          })}
        </div>
        {data && (
          <div className="mt-5 pt-4 border-t border-emerald-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-xs text-[#374151]">Batch Dipindai</p>
              <p className="font-extrabold text-[#064e3b]">{data.batchCount}</p>
            </div>
            <div>
              <p className="text-xs text-[#374151]">Rekomendasi</p>
              <p className="font-extrabold text-[#064e3b]">{data.items.length} SKU</p>
            </div>
            <div>
              <p className="text-xs text-[#374151]">Proyeksi Diselamatkan</p>
              <p className="font-extrabold text-[#059669]">{formatRupiah(data.summary.writeOffAvoided)}</p>
            </div>
            <div>
              <p className="text-xs text-[#374151]">Save Rate</p>
              <p className="font-extrabold text-[#064e3b]">{data.summary.saveRate}%</p>
            </div>
          </div>
        )}
      </section>

      {data && (
        <>
          <section className="space-y-3">
            <h2 className="font-extrabold text-[#064e3b]">2. Kartu Rekomendasi Interaktif</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {data.items.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.25) }}
                  whileHover={{ y: -3 }}
                  className={`clay-card rounded-3xl p-5 transition-opacity ${
                    item.selected ? "ring-2 ring-[#10b981]/60" : "opacity-65"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-extrabold text-[#064e3b] text-sm">{item.productName}</p>
                      <p className="text-xs text-[#374151] mt-0.5">
                        {CATEGORY_LABELS[item.category]} · {item.batchCode} · H-{item.daysToExpiry}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={item.selected}
                      disabled={!editable || savingId === item.id}
                      onChange={() => handleToggleSelect(item)}
                      className="w-5 h-5 accent-[#059669] mt-0.5 cursor-pointer"
                      aria-label={`Pilih ${item.productName}`}
                    />
                  </div>
                  <p className="text-xs text-[#374151] mt-3 leading-relaxed">{item.reason}</p>
                  <div className="mt-4 pt-3 border-t border-emerald-100/70 flex items-center justify-between gap-2 text-xs">
                    <span className="clay-pill-peach px-2.5 py-1 rounded-full font-extrabold">
                      -{item.discountPct}% → {formatRupiah(item.finalPrice)}
                    </span>
                    <span className="font-bold text-[#059669]">
                      Hemat {formatRupiah(item.writeOffAvoided)}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          <section className="clay-card rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-emerald-100">
              <h2 className="font-extrabold text-[#064e3b]">3. Tabel Perbandingan Harga</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#ecfdf5] text-[#064e3b] text-xs font-bold">
                  <tr>
                    <th className="px-4 py-3">Nama Produk</th>
                    <th className="px-4 py-3 text-right">Stok</th>
                    <th className="px-4 py-3 text-right">Sisa Hari</th>
                    <th className="px-4 py-3 text-right">HPP</th>
                    <th className="px-4 py-3 text-right">Harga Awal</th>
                    <th className="px-4 py-3 text-right">Harga Diskon</th>
                    <th className="px-4 py-3 text-right">Potensi Diselamatkan</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-50">
                  {data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-[#fef9c3]/25 transition-colors">
                      <td className="px-4 py-3 font-bold text-[#064e3b]">{item.productName}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{item.qty}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{item.daysToExpiry}h</td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#374151]">
                        {formatRupiah(item.hppUnit)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#6b7280] line-through">
                        {formatRupiah(item.originalPrice)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-extrabold text-[#064e3b]">
                        {formatRupiah(item.finalPrice)} (-{item.discountPct}%)
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold text-[#059669]">
                        {formatRupiah(item.writeOffAvoided)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                            item.belowHpp
                              ? "clay-pill-peach"
                              : item.selected
                                ? "clay-pill-mint"
                                : "bg-gray-100 text-[#6b7280]"
                          }`}
                        >
                          {item.belowHpp ? "Di bawah HPP" : item.selected ? "Siap Ajukan" : "Dikecualikan"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
