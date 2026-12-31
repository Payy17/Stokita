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
      <div className="min-h-screen flex items-center justify-center bg-[#f5f3ee]">
        <Loader2 className="w-6 h-6 animate-spin text-[#066839]" />
      </div>
    );
  }

  if (doneStatus) {
    return (
      <main className="min-h-screen bg-[#f5f3ee] flex items-center justify-center p-4">
        <div className="w-full max-w-md pos-card p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#e6f2ec] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6 text-[#066839]" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#11221a]">Keputusan Tersimpan</h1>
          <p className="text-sm text-[#55665e]">
            Status draf menjadi <strong className="text-[#11221a]">{doneStatus}</strong>. Tautan ini sudah tidak berlaku.
          </p>
          <div className="pt-2 flex justify-center gap-2.5">
            <Link href="/store" className="pos-btn-primary px-5 inline-flex items-center text-sm">
              Buka Etalase
            </Link>
            <Link href="/logs" className="pos-btn-outline px-5 inline-flex items-center text-sm">
              Lihat Logs
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-[#f5f3ee] flex items-center justify-center p-4">
        <div className="w-full max-w-md pos-card p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#fce8e6] flex items-center justify-center mx-auto">
            <XCircle className="w-6 h-6 text-[#b3261e]" />
          </div>
          <h1 className="text-xl font-extrabold text-[#11221a]">Tautan Tidak Aktif</h1>
          <p className="text-sm text-[#55665e]">{error || "Tautan review tidak valid atau sudah digunakan."}</p>
          <Link href="/" className="inline-block text-sm font-bold text-[#066839] hover:underline">
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f3ee] py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="pos-card-teal p-6">
          <p className="text-xs font-semibold text-white/80">Persetujuan Pemilik · Token Sekali Pakai</p>
          <h1 className="text-2xl font-extrabold mt-1">
            Review Flash Sale {data.draft.promoDate}
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="pos-card p-5">
            <p className="text-xs font-bold text-[#55665e]">Potensi Diselamatkan</p>
            <p className="text-2xl font-extrabold text-[#11221a] mt-1 tabular-nums">
              {formatRupiah(data.summary.writeOffAvoided)}
            </p>
          </div>
          <div className="pos-card p-5">
            <p className="text-xs font-bold text-[#55665e]">Save Rate</p>
            <p className="text-2xl font-extrabold text-[#066839] mt-1 tabular-nums">{data.summary.saveRate}%</p>
          </div>
          <div className="pos-card p-5">
            <label htmlFor="bossEndsAt" className="block text-xs font-bold text-[#55665e] mb-1">
              Jam Tutup Sesi (WIB)
            </label>
            <input
              id="bossEndsAt"
              type="time"
              min="16:30"
              max="23:59"
              value={endsAtTime}
              onChange={(event) => setEndsAtTime(event.target.value)}
              className="pos-input w-full px-3 text-sm font-bold"
            />
          </div>
        </div>

        <section className="pos-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#fcfbf9] border-b border-[#dce3de] text-[#55665e] text-xs font-bold">
                <tr>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">HPP</th>
                  <th className="px-4 py-3 text-right">Harga Awal</th>
                  <th className="px-4 py-3 text-right">Harga Promo</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8ede9]">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#f0f3f0]">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#11221a]">{item.productName}</p>
                      <p className="text-xs text-[#55665e] mt-0.5">{item.reason}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold">{item.qty}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#55665e]">{formatRupiah(item.hppUnit)}</td>
                    <td className="px-4 py-3 text-right tabular-nums line-through text-[#55665e]">
                      {formatRupiah(item.originalPrice)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-extrabold text-[#066839]">
                      {formatRupiah(item.finalPrice)} (-{item.discountPct}%)
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded text-xs font-bold ${
                          item.belowHpp ? "bg-[#f8ecd6] text-[#11221a]" : "bg-[#e6f2ec] text-[#066839]"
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

        <section className="pos-card p-5 space-y-4">
          {data.summary.hasBelowHpp && (
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#f8ecd6] border border-[#c99a45] cursor-pointer">
              <input
                type="checkbox"
                checked={confirmLossOverride}
                onChange={(event) => setConfirmLossOverride(event.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#066839]"
              />
              <span className="text-sm text-[#11221a] font-medium">
                <AlertTriangle className="w-4 h-4 inline mr-1.5 -mt-0.5" />
                Saya menyetujui penjualan di bawah HPP untuk SKU yang ditandai.
              </span>
            </label>
          )}

          <div>
            <label htmlFor="bossNote" className="block text-xs font-bold text-[#55665e] mb-1">
              Catatan Revisi / Alasan Penolakan (wajib untuk Revisi atau Tolak)
            </label>
            <textarea
              id="bossNote"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Contoh: Kurangi diskon untuk item tertentu menjadi 35%."
              className="pos-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#fce8e6] text-sm font-semibold text-[#b3261e]">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("APPROVE")}
              className="pos-btn-primary inline-flex items-center justify-center gap-2 px-4 text-sm disabled:opacity-60 cursor-pointer"
            >
              {submitting === "APPROVE" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Setujui &amp; Tayangkan
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("REVISE")}
              className="pos-btn-outline inline-flex items-center justify-center gap-2 px-4 text-sm disabled:opacity-60 cursor-pointer"
            >
              {submitting === "REVISE" ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
              Minta Revisi
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => submitDecision("REJECT")}
              className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-lg bg-[#fce8e6] border border-[#f5c2c0] text-[#b3261e] font-bold text-sm disabled:opacity-60 cursor-pointer"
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
