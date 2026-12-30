"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface ReviewPayload {
  draft: {
    id: string;
    status: string;
    promoDate: string;
    endsAtTime: string;
    revisionNote: string | null;
  };
  summary: {
    writeOffAvoided: number;
    totalHppExposure: number;
    saveRate: number;
    hasBelowHpp: boolean;
  };
  items: Array<{
    id: string;
    productName: string;
    unit: string;
    qty: number;
    originalPrice: number;
    discountPct: number;
    finalPrice: number;
    hppUnit: number;
    daysToExpiry: number;
    reason: string;
    belowHpp: boolean;
  }>;
}

export function BossReviewClient({ token }: { token: string }) {
  const [data, setData] = useState<ReviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [endsAtTime, setEndsAtTime] = useState("21:00");
  const [confirmLossOverride, setConfirmLossOverride] = useState(false);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [doneStatus, setDoneStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("Token review tidak ditemukan pada tautan.");
      setLoading(false);
      return;
    }

    fetch(`/api/boss-review?token=${encodeURIComponent(token)}`)
      .then(async (response) => {
        const payload = (await response.json().catch(() => ({}))) as ReviewPayload & { error?: string };
        if (!response.ok) {
          setError(payload.error || "Tautan review tidak dapat dibuka.");
          return;
        }
        setData(payload);
        setEndsAtTime(payload.draft.endsAtTime || "21:00");
      })
      .catch(() => setError("Gagal menghubungi server."))
      .finally(() => setLoading(false));
  }, [token]);

  async function submitDecision(action: "APPROVE" | "REVISE" | "REJECT") {
    setError(null);
    setSubmitting(action);
    try {
      const response = await fetch("/api/boss-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          action,
          note: note.trim() || undefined,
          confirmLossOverride,
          endsAtTime,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string; status?: string };
      if (!response.ok) {
        setError(payload.error || "Keputusan gagal disimpan.");
        return;
      }
      setDoneStatus(payload.status || action);
    } finally {
      setSubmitting(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bakery-mesh">
        <Loader2 className="w-6 h-6 animate-spin text-[#059669]" />
      </div>
    );
  }

  if (doneStatus) {
    return (
      <main className="min-h-screen bakery-mesh flex items-center justify-center p-4">
        <div className="w-full max-w-md clay-card rounded-3xl p-7 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl clay-pill-mint flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7 text-[#059669]" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#064e3b]">Keputusan Tersimpan</h1>
          <p className="text-sm text-[#374151]">
            Status draf menjadi <span className="font-bold text-[#064e3b]">{doneStatus}</span>. Tautan ini sudah tidak berlaku.
          </p>
          <div className="pt-2 flex justify-center gap-2.5">
            <Link href="/store" className="px-5 py-2.5 rounded-full clay-btn-primary text-sm font-bold">
              Buka Etalase
            </Link>
            <Link href="/logs" className="px-5 py-2.5 rounded-full clay-btn-soft text-sm font-bold">
              Lihat Logs
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bakery-mesh flex items-center justify-center p-4">
        <div className="w-full max-w-md clay-card rounded-3xl p-7 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl clay-pill-peach flex items-center justify-center mx-auto">
            <XCircle className="w-7 h-7 text-[#9a3412]" />
          </div>
          <h1 className="text-xl font-extrabold text-[#064e3b]">Tautan Tidak Aktif</h1>
          <p className="text-sm text-[#374151]">{error || "Tautan review tidak valid atau sudah digunakan."}</p>
          <Link href="/" className="inline-block text-sm font-bold text-[#059669] hover:underline">
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bakery-mesh py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="clay-hero text-white rounded-3xl p-6 sm:p-7">
          <p className="text-xs font-semibold text-emerald-100">Persetujuan Pemilik · Token Sekali Pakai</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight">
            Review Flash Sale {data.draft.promoDate}
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="clay-card rounded-3xl p-5">
            <p className="text-xs font-bold text-[#374151]">Potensi Diselamatkan</p>
            <p className="text-2xl font-extrabold text-[#064e3b] mt-1 tabular-nums">
              {formatRupiah(data.summary.writeOffAvoided)}
            </p>
          </div>
          <div className="clay-card rounded-3xl p-5">
            <p className="text-xs font-bold text-[#374151]">Save Rate</p>
            <p className="text-2xl font-extrabold text-[#059669] mt-1 tabular-nums">{data.summary.saveRate}%</p>
          </div>
          <div className="clay-card rounded-3xl p-5">
            <label htmlFor="bossEndsAt" className="block text-xs font-bold text-[#374151] mb-1.5">
              Jam Tutup Sesi (WIB)
            </label>
            <input
              id="bossEndsAt"
              type="time"
              min="16:30"
              max="23:59"
              value={endsAtTime}
              onChange={(event) => setEndsAtTime(event.target.value)}
              className="clay-input w-full px-3.5 py-2 rounded-2xl text-sm font-bold text-[#064e3b] focus:outline-none"
            />
          </div>
        </div>

        <section className="clay-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#ecfdf5]/60 text-[#064e3b] text-xs font-bold">
                <tr>
                  <th className="px-5 py-3.5">Produk</th>
                  <th className="px-5 py-3.5 text-right">Qty</th>
                  <th className="px-5 py-3.5 text-right">HPP</th>
                  <th className="px-5 py-3.5 text-right">Harga Awal</th>
                  <th className="px-5 py-3.5 text-right">Harga Promo</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#fffdf8]">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#064e3b]">{item.productName}</p>
                      <p className="text-xs text-[#6b7280] mt-0.5">{item.reason}</p>
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-semibold">{item.qty}</td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-[#374151]">{formatRupiah(item.hppUnit)}</td>
                    <td className="px-5 py-3.5 text-right tabular-nums line-through text-[#6b7280]">
                      {formatRupiah(item.originalPrice)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-extrabold text-[#059669]">
                      {formatRupiah(item.finalPrice)} (-{item.discountPct}%)
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          item.belowHpp ? "clay-pill-butter" : "clay-pill-mint"
                        }`}
                      >
                        {item.belowHpp ? "Di bawah HPP" : "Aman"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="clay-card rounded-3xl p-6 space-y-4">
          {data.summary.hasBelowHpp && (
            <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#fef3c7]/70 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmLossOverride}
                onChange={(event) => setConfirmLossOverride(event.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#92400e]"
              />
              <span className="text-sm text-[#92400e] font-medium">
                <AlertTriangle className="w-4 h-4 inline mr-1.5 -mt-0.5" />
                Saya menyetujui penjualan di bawah HPP untuk SKU yang ditandai.
              </span>
            </label>
          )}

          <div>
            <label htmlFor="bossNote" className="block text-xs font-bold text-[#374151] mb-1.5">
              Catatan Revisi / Alasan Penolakan (wajib untuk Revisi atau Tolak)
            </label>
            <textarea
              id="bossNote"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Contoh: Kurangi diskon untuk item tertentu menjadi 35%."
              className="clay-input w-full px-4 py-3 rounded-2xl text-sm focus:outline-none"
            />
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-[#ffedd5] text-sm font-semibold text-[#9a3412]">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("APPROVE")}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-full clay-btn-primary font-bold text-sm disabled:opacity-60 cursor-pointer"
            >
              {submitting === "APPROVE" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Setujui &amp; Tayangkan
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("REVISE")}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-full clay-pill-butter font-bold text-sm disabled:opacity-60 cursor-pointer"
            >
              {submitting === "REVISE" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
              Minta Revisi
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("REJECT")}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-full clay-pill-peach font-bold text-sm disabled:opacity-60 cursor-pointer"
            >
              {submitting === "REJECT" ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
              Tolak
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
