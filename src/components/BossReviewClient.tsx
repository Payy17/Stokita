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
        const payload = (await response.json()) as ReviewPayload & { error?: string };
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
      const payload = (await response.json()) as { error?: string; status?: string };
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
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7f5]">
        <Loader2 className="w-6 h-6 animate-spin text-[#064e3b]" />
      </div>
    );
  }

  if (doneStatus) {
    return (
      <main className="min-h-screen bg-[#f4f7f5] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 shadow-sm text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-[#10b981] mx-auto" />
          <h1 className="text-xl font-bold text-[#064e3b]">Keputusan Tersimpan</h1>
          <p className="text-sm text-[#374151]">
            Status draf diperbarui menjadi <span className="font-bold">{doneStatus}</span>. Tautan ini sekarang sudah tidak berlaku.
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <Link href="/store" className="px-4 py-2 rounded-lg bg-[#064e3b] text-white text-sm font-semibold">
              Lihat /store
            </Link>
            <Link href="/logs" className="px-4 py-2 rounded-lg bg-[#d1fae5] text-[#064e3b] text-sm font-semibold">
              Lihat /logs
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-[#f4f7f5] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 shadow-sm text-center space-y-3">
          <XCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h1 className="text-lg font-bold text-[#064e3b]">Tautan Tidak Aktif</h1>
          <p className="text-sm text-[#374151]">{error || "Tautan review tidak valid atau sudah digunakan."}</p>
          <Link href="/" className="inline-block text-sm font-semibold text-[#064e3b] hover:underline">
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f7f5] py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#064e3b] text-white rounded-xl p-6">
          <p className="text-xs font-semibold text-emerald-200">Persetujuan Pemilik (Token SHA-256 Sekali Pakai)</p>
          <h1 className="text-2xl font-bold mt-1">Review Draf Flash Sale {data.draft.promoDate}</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <p className="text-xs text-[#6b7280]">Write-off Avoided</p>
            <p className="text-xl font-extrabold text-[#064e3b] mt-1">
              {formatRupiah(data.summary.writeOffAvoided)}
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <p className="text-xs text-[#6b7280]">Save Rate</p>
            <p className="text-xl font-extrabold text-[#064e3b] mt-1">{data.summary.saveRate}%</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
            <label htmlFor="bossEndsAt" className="block text-xs text-[#6b7280] mb-1">
              Atur Jam Tutup Sesi (WIB)
            </label>
            <input
              id="bossEndsAt"
              type="time"
              min="16:30"
              max="23:59"
              value={endsAtTime}
              onChange={(event) => setEndsAtTime(event.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm font-semibold text-[#064e3b]"
            />
          </div>
        </div>

        <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f4f7f5] text-[#374151] text-xs font-semibold">
                <tr>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">HPP</th>
                  <th className="px-4 py-3 text-right">Harga Awal</th>
                  <th className="px-4 py-3 text-right">Harga Promo</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#111827]">{item.productName}</p>
                      <p className="text-xs text-[#6b7280]">{item.reason}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{item.qty}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(item.hppUnit)}</td>
                    <td className="px-4 py-3 text-right tabular-nums line-through text-[#6b7280]">
                      {formatRupiah(item.originalPrice)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-[#064e3b]">
                      {formatRupiah(item.finalPrice)} (-{item.discountPct}%)
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          item.belowHpp ? "bg-amber-100 text-amber-900" : "bg-[#d1fae5] text-[#064e3b]"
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

        <section className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
          {data.summary.hasBelowHpp && (
            <label className="flex items-start gap-3 p-3.5 rounded-lg bg-amber-50 border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmLossOverride}
                onChange={(event) => setConfirmLossOverride(event.target.checked)}
                className="w-4 h-4 mt-0.5 accent-amber-700"
              />
              <span className="text-sm text-amber-900">
                <AlertTriangle className="w-4 h-4 inline mr-1 -mt-0.5" />
                Saya menyetujui penjualan di bawah HPP untuk SKU yang ditandai (<code>confirmLossOverride</code>).
              </span>
            </label>
          )}

          <div>
            <label htmlFor="bossNote" className="block text-sm font-semibold text-[#374151] mb-1.5">
              Catatan Revisi / Alasan Penolakan (wajib untuk Revisi atau Tolak)
            </label>
            <textarea
              id="bossNote"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Contoh: Kurangi diskon untuk Susu Segar 1L menjadi 35%."
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#10b981]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("APPROVE")}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#064e3b] text-white font-semibold text-sm hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting === "APPROVE" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Setujui (Approved)
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("REVISE")}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-amber-100 text-amber-900 font-semibold text-sm hover:bg-amber-200 disabled:opacity-60 cursor-pointer"
            >
              {submitting === "REVISE" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
              Minta Revisi
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("REJECT")}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-red-600 text-white font-semibold text-sm hover:bg-red-700 disabled:opacity-60 cursor-pointer"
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
