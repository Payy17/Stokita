"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ExternalLink, Loader2, Send, Share2 } from "lucide-react";
import { APPROVAL_LABELS, formatRupiah } from "@/lib/format";
import type { ApprovalStatus } from "@prisma/client";

export interface ApprovalDraftData {
  id: string;
  promoDate: string;
  status: ApprovalStatus;
  endsAtTime: string;
  revisionNote: string | null;
  rejectReason: string | null;
  shareUrl: string;
  summary: {
    writeOffAvoided: number;
    totalHppExposure: number;
    saveRate: number;
    hasBelowHpp: boolean;
  };
  items: Array<{
    id: string;
    productName: string;
    batchCode: string;
    maxQty: number;
    qty: number;
    selected: boolean;
    originalPrice: number;
    discountPct: number;
    finalPrice: number;
    hppUnit: number;
    daysToExpiry: number;
    writeOffAvoided: number;
  }>;
}

export function ApprovalsClient({ initialDraft }: { initialDraft: ApprovalDraftData | null }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initialDraft);
  const [endsAtTime, setEndsAtTime] = useState(initialDraft?.endsAtTime || "21:00");
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reviewUrl, setReviewUrl] = useState<string | null>(null);

  if (!draft) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-8 text-center space-y-3">
        <h1 className="text-xl font-bold text-[#064e3b]">Belum Ada Draf Promo</h1>
        <p className="text-sm text-[#374151]">Jalankan pindai harian di Ruang Agen AI untuk membuat draf pertama.</p>
        <Link
          href="/agent"
          className="inline-flex px-4 py-2.5 rounded-lg bg-[#064e3b] text-white text-sm font-semibold"
        >
          Ke Ruang Agen AI
        </Link>
      </div>
    );
  }

  const editable = draft.status === "DRAFT" || draft.status === "REVISION_REQUESTED";

  async function saveDraftChanges() {
    if (!draft) return;
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      const response = await fetch(`/api/approvals/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endsAtTime,
          items: draft.items.map((item) => ({
            id: item.id,
            selected: item.selected,
            qty: item.qty,
            discountPct: item.discountPct,
          })),
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        summary?: ApprovalDraftData["summary"];
      };
      if (!response.ok) {
        setError(payload.error || "Gagal menyimpan perubahan.");
        return;
      }
      if (payload.summary) {
        setDraft({ ...draft, summary: payload.summary, endsAtTime });
      }
      setMessage("Perubahan draf disimpan.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitToBoss() {
    if (!draft) return;
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      await fetch(`/api/approvals/${draft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endsAtTime,
          items: draft.items.map((item) => ({
            id: item.id,
            selected: item.selected,
            qty: item.qty,
            discountPct: item.discountPct,
          })),
        }),
      });

      const response = await fetch(`/api/approvals/${draft.id}/submit`, { method: "POST" });
      const payload = (await response.json()) as {
        error?: string;
        reviewUrl?: string;
        status?: ApprovalStatus;
      };
      if (!response.ok) {
        setError(payload.error || "Gagal mengirim draf ke bos.");
        return;
      }
      setDraft({ ...draft, status: payload.status || "PENDING_BOSS" });
      setReviewUrl(payload.reviewUrl || null);
      setMessage("Draf dikirim ke email bos dengan tautan bertoken SHA-256 (sekali pakai, 24 jam).");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  function updateItem(id: string, patch: Partial<ApprovalDraftData["items"][number]>) {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
          }
        : prev
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#064e3b]">Approvals &amp; Pengajuan Bos</h1>
          <p className="text-sm text-[#374151] mt-0.5">
            Tanggal promo {draft.promoDate} · Status:{" "}
            <span className="font-semibold text-[#064e3b]">{APPROVAL_LABELS[draft.status]}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {draft.status === "APPROVED" && (
            <a
              href={draft.shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#d1fae5] text-[#064e3b] text-sm font-semibold hover:bg-emerald-200"
            >
              <Share2 className="w-4 h-4" />
              Bagikan ke WhatsApp
            </a>
          )}
          {editable && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={saveDraftChanges}
                className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-[#064e3b] text-sm font-semibold hover:bg-gray-50 cursor-pointer"
              >
                {saving ? "Menyimpan..." : "Simpan Draf"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitToBoss}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#064e3b] text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Kirim ke Bos
              </button>
            </>
          )}
        </div>
      </div>

      {draft.revisionNote && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <p className="font-bold">Catatan Revisi dari Bos</p>
          <p className="mt-1">{draft.revisionNote}</p>
        </div>
      )}

      {draft.rejectReason && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          <p className="font-bold">Draf Ditolak Bos</p>
          <p className="mt-1">{draft.rejectReason}</p>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {message && (
        <div className="p-4 rounded-xl bg-[#d1fae5]/70 border border-emerald-200 text-sm text-[#064e3b] space-y-2">
          <p className="font-semibold">{message}</p>
          {reviewUrl && (
            <a
              href={reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold underline"
            >
              Buka Tautan Review Bos (Demo)
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-[#6b7280]">Write-off Avoided</p>
          <p className="text-xl font-extrabold text-[#064e3b] mt-1">
            {formatRupiah(draft.summary.writeOffAvoided)}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-[#6b7280]">Save Rate</p>
          <p className="text-xl font-extrabold text-[#064e3b] mt-1">{draft.summary.saveRate}%</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <label htmlFor="endsAtTime" className="block text-xs text-[#6b7280] mb-1">
            Jam Tutup &amp; Batas Ambil (WIB)
          </label>
          <input
            id="endsAtTime"
            type="time"
            min="16:30"
            max="23:59"
            disabled={!editable}
            value={endsAtTime}
            onChange={(event) => setEndsAtTime(event.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm font-semibold text-[#064e3b] disabled:bg-gray-100"
          />
        </div>
      </div>

      <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f4f7f5] text-[#374151] text-xs font-semibold">
              <tr>
                <th className="px-4 py-3">Ikut</th>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3 text-right">Qty Promo</th>
                <th className="px-4 py-3 text-right">Diskon (%)</th>
                <th className="px-4 py-3 text-right">HPP</th>
                <th className="px-4 py-3 text-right">Harga Diskon</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {draft.items.map((item) => {
                const belowHpp = item.finalPrice < item.hppUnit;
                return (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        disabled={!editable}
                        onChange={(event) => updateItem(item.id, { selected: event.target.checked })}
                        className="w-4 h-4 accent-[#064e3b]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#111827]">{item.productName}</p>
                      <p className="text-xs text-[#6b7280]">{item.batchCode} · H-{item.daysToExpiry}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min={1}
                        max={item.maxQty}
                        disabled={!editable}
                        value={item.qty}
                        onChange={(event) => updateItem(item.id, { qty: Number(event.target.value) })}
                        className="w-16 px-2 py-1 rounded border border-gray-300 text-right tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min={5}
                        max={70}
                        disabled={!editable}
                        value={item.discountPct}
                        onChange={(event) => updateItem(item.id, { discountPct: Number(event.target.value) })}
                        className="w-16 px-2 py-1 rounded border border-gray-300 text-right tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#374151]">
                      {formatRupiah(item.hppUnit)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-[#064e3b]">
                      {formatRupiah(item.finalPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          belowHpp ? "bg-amber-100 text-amber-900" : "bg-[#d1fae5] text-[#064e3b]"
                        }`}
                      >
                        {belowHpp ? "Di bawah HPP" : "Aman"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
