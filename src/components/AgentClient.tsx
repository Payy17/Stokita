"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ExternalLink, Loader2, RotateCcw, Send, Sparkles } from "lucide-react";
import { AgentChatPanel } from "@/components/AgentChatPanel";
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
  source?: "gemini" | "rule-engine";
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
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [reviewUrl, setReviewUrl] = useState<string | null>(null);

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
        source?: "gemini" | "rule-engine";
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
        source: payload.source,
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

  async function handleQuickApprove() {
    if (!data) return;
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch(`/api/approvals/${data.draftId}/submit`, { method: "POST" });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        reviewUrl?: string;
        status?: string;
      };
      if (!response.ok) {
        setError(payload.error || "Gagal mengirim draf ke bos.");
        return;
      }
      setData((prev) => (prev ? { ...prev, status: payload.status || "PENDING_BOSS" } : prev));
      setReviewUrl(payload.reviewUrl || null);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetDraft() {
    if (!window.confirm("Reset draf hari ini agar bisa dipindai ulang dengan Stokita AI?")) return;
    setError(null);
    setResetting(true);
    try {
      const response = await fetch("/api/agent/draft", { method: "DELETE" });
      if (!response.ok) {
        setError("Gagal mereset draf hari ini.");
        return;
      }
      setData(null);
      setReviewUrl(null);
      setActiveStep(-1);
    } finally {
      setResetting(false);
    }
  }

  const editable = data && (data.status === "DRAFT" || data.status === "REVISION_REQUESTED");

  return (
    <div className="space-y-5">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-[#17201f]">Aturan Diskon &amp; Pindai Harian</h1>
          <p className="text-sm text-[#566260] mt-0.5">
            Pindai stok near-expiry harian untuk menyusun rekomendasi harga promo.
          </p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={scanning || resetting}
            onClick={handleRunScan}
            className="pos-btn-primary px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm whitespace-nowrap cursor-pointer disabled:opacity-70"
          >
            {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Pindai Harian
          </button>
          {data && (
            <>
              <button
                type="button"
                disabled={resetting}
                onClick={handleResetDraft}
                className="px-3.5 min-h-[44px] rounded-lg border border-[#f5c2c0] bg-[#fce8e6] text-[#b3261e] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                Reset Draf
              </button>
              <Link
                href="/approvals"
                className="pos-btn-outline px-3.5 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm whitespace-nowrap"
              >
                Approvals
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#fce8e6] text-sm font-semibold text-[#b3261e]">
          {error}
        </div>
      )}

      <section className="pos-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-bold text-[#17201f]">1. Log Proses Pindai Bertahap</h2>
          {data && (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded text-xs font-bold ${
                  data.source === "gemini"
                    ? "bg-[#e3f1ef] text-[#0b6b66]"
                    : "bg-[#fff4d6] text-[#17201f]"
                }`}
              >
                {data.source === "gemini" ? "Stokita AI · Gemini 3.5 Flash-Lite" : "Fallback Rule Engine"}
              </span>
              <span className="font-mono text-xs bg-[#f1f1ed] border border-[#dcdcd6] px-2.5 py-1 rounded">
                {data.lockKey}
              </span>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SCAN_STEPS.map((label, index) => {
            const done = activeStep > index || activeStep === SCAN_STEPS.length;
            const current = scanning && activeStep === index;
            return (
              <div
                key={label}
                className={`p-3.5 rounded-xl border ${
                  done
                    ? "bg-[#e3f1ef]/70 border-[#0b6b66]/30"
                    : current
                      ? "bg-[#fff4d6] border-[#e0ab2d]"
                      : "bg-[#fafaf8] border-[#ecece8]"
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#0b6b66] shrink-0" />
                  ) : current ? (
                    <Loader2 className="w-4 h-4 text-[#0b6b66] animate-spin shrink-0" />
                  ) : (
                    <span className="w-5 h-5 rounded-full border border-[#dcdcd6] bg-white text-[11px] font-bold text-[#566260] flex items-center justify-center shrink-0">
                      {index + 1}
                    </span>
                  )}
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#0b6b66]">
                    Tahap {index + 1}
                  </span>
                </div>
                <p className={`text-xs leading-snug ${done || current ? "text-[#17201f] font-semibold" : "text-[#566260]"}`}>
                  {label}
                </p>
              </div>
            );
          })}
        </div>
        {data && (
          <div className="mt-4 pt-4 border-t border-[#dcdcd6] grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-[#fafaf8] border border-[#ecece8]">
              <p className="text-[11px] font-semibold text-[#566260]">Batch Dipindai</p>
              <p className="text-lg font-extrabold text-[#17201f] tabular-nums">{data.batchCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-[#fafaf8] border border-[#ecece8]">
              <p className="text-[11px] font-semibold text-[#566260]">Rekomendasi</p>
              <p className="text-lg font-extrabold text-[#17201f] tabular-nums">{data.items.length} SKU</p>
            </div>
            <div className="p-3 rounded-lg bg-[#e3f1ef]/60 border border-[#0b6b66]/20">
              <p className="text-[11px] font-semibold text-[#0b6b66]">Proyeksi Diselamatkan</p>
              <p className="text-lg font-extrabold text-[#0b6b66] tabular-nums">{formatRupiah(data.summary.writeOffAvoided)}</p>
            </div>
            <div className="p-3 rounded-lg bg-[#fafaf8] border border-[#ecece8]">
              <p className="text-[11px] font-semibold text-[#566260]">Save Rate</p>
              <p className="text-lg font-extrabold text-[#17201f] tabular-nums">{data.summary.saveRate}%</p>
            </div>
          </div>
        )}
      </section>

      {data && (
        <>
          <section className="pos-card-teal p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#ffc94a]">
                Stokita AI · Konfirmasi Rekomendasi
              </p>
              <p className="text-sm sm:text-base font-bold mt-1">
                {reviewUrl
                  ? "Draf sudah dikirim ke bos. Klik tautan untuk menyetujui & menayangkan."
                  : editable
                    ? `${data.items.filter((i) => i.selected).length} SKU dipilih. Setujui hasil analisis untuk diajukan ke bos?`
                    : `Status draf saat ini: ${data.status}.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {reviewUrl ? (
                <a
                  href={reviewUrl}
                  className="pos-btn-primary px-5 inline-flex items-center gap-2 text-sm"
                >
                  Buka Review Bos
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                editable && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleQuickApprove}
                    className="pos-btn-primary px-5 inline-flex items-center gap-2 text-sm cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Setujui &amp; Kirim ke Bos
                  </button>
                )
              )}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-bold text-[#17201f]">2. Kartu Rekomendasi Interaktif</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {data.items.map((item) => (
                <div
                  key={item.id}
                  className={`pos-card p-4 ${item.selected ? "border-[#0b6b66]" : "opacity-65"}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#17201f] text-sm">{item.productName}</p>
                      <p className="text-xs text-[#566260]">
                        {CATEGORY_LABELS[item.category]} · {item.batchCode} · Sisa {item.daysToExpiry} hari
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={item.selected}
                      disabled={!editable || savingId === item.id}
                      onChange={() => handleToggleSelect(item)}
                      className="w-5 h-5 accent-[#0b6b66] cursor-pointer"
                      aria-label={`Pilih ${item.productName}`}
                    />
                  </div>
                  <p className="text-xs text-[#566260] mt-2.5 leading-relaxed">{item.reason}</p>
                  <div className="mt-3 pt-3 border-t border-[#ecece8] flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0b6b66]">
                      -{item.discountPct}% → {formatRupiah(item.finalPrice)}
                    </span>
                    <span className="font-semibold text-[#17201f]">
                      Hemat {formatRupiah(item.writeOffAvoided)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="pos-card overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[#dcdcd6]">
              <h2 className="font-bold text-[#17201f]">3. Tabel Perbandingan Harga</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f7f7f4] text-[#566260] text-xs font-bold border-b border-[#dcdcd6]">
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
                <tbody className="divide-y divide-[#ecece8]">
                  {data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-[#f7f7f4]">
                      <td className="px-4 py-3 font-bold text-[#17201f]">{item.productName}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{item.qty}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{item.daysToExpiry} hari</td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#566260]">
                        {formatRupiah(item.hppUnit)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#566260] line-through">
                        {formatRupiah(item.originalPrice)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-extrabold text-[#0b6b66]">
                        {formatRupiah(item.finalPrice)} (-{item.discountPct}%)
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold text-[#17201f]">
                        {formatRupiah(item.writeOffAvoided)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
                            item.belowHpp
                              ? "bg-[#fce8e6] text-[#b3261e]"
                              : item.selected
                                ? "bg-[#e3f1ef] text-[#0b6b66]"
                                : "bg-[#f1f1ed] text-[#566260]"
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

      <AgentChatPanel />
    </div>
  );
}
