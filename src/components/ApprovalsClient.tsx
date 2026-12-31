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
      <div className="pos-card p-10 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#11221a]">Belum Ada Draf Promo</h1>
        <p className="text-sm text-[#55665e]">Jalankan pindai harian di Aturan Diskon untuk membuat draf pertama.</p>
        <Link
          href="/agent"
          className="pos-btn-primary px-6 inline-flex items-center justify-center text-sm"
        >
          Ke Aturan Diskon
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
      const payload = (await response.json().catch(() => ({}))) as {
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
      const payload = (await response.json().catch(() => ({}))) as {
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
      setMessage("Draf dikirim ke bos. Klik tautan di bawah untuk menyetujui dan menayangkan ke etalase pembeli.");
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#11221a]">Approvals &amp; Pengajuan Bos</h1>
          <p className="text-sm text-[#55665e] mt-0.5">
            Tanggal promo {draft.promoDate} · Status:{" "}
            <strong className="text-[#066839]">{APPROVAL_LABELS[draft.status]}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {draft.status === "APPROVED" && (
            <>
              <Link
                href="/store"
                className="pos-btn-primary px-4 inline-flex items-center gap-2 text-sm"
              >
                Lihat di Etalase
                <ExternalLink className="w-4 h-4" />
              </Link>
              <a
                href={draft.shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pos-btn-teal px-4 inline-flex items-center gap-2 text-sm"
              >
                <Share2 className="w-4 h-4" />
                Bagikan WA
              </a>
            </>
          )}
          {editable && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={saveDraftChanges}
                className="pos-btn-outline px-4 text-sm cursor-pointer"
              >
                {saving ? "Menyimpan..." : "Simpan Draf"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitToBoss}
                className="pos-btn-primary px-4 inline-flex items-center gap-2 text-sm disabled:opacity-60 cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Kirim ke Bos
              </button>
            </>
          )}
        </div>
      </div>

      {draft.revisionNote && (
        <div className="p-4 rounded-xl bg-[#f8ecd6] border border-[#c99a45] text-sm text-[#11221a]">
          <p className="font-bold">Catatan Revisi dari Bos</p>
          <p className="mt-1">{draft.revisionNote}</p>
        </div>
      )}

      {draft.rejectReason && (
        <div className="p-4 rounded-xl bg-[#fce8e6] border border-[#f5c2c0] text-sm text-[#b3261e]">
          <p className="font-bold">Draf Ditolak Bos</p>
          <p className="mt-1">{draft.rejectReason}</p>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-[#fce8e6] text-sm font-semibold text-[#b3261e]">{error}</div>
      )}

      {message && (
        <div className="p-4 rounded-xl bg-[#e6f2ec] border border-[#066839]/20 text-sm text-[#066839] space-y-2.5">
          <p className="font-bold">{message}</p>
          {reviewUrl && (
            <a
              href={reviewUrl}
              className="pos-btn-teal px-4 inline-flex items-center gap-1.5 text-xs"
            >
              Buka Halaman Review Bos
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="pos-card-teal p-5">
          <p className="text-xs font-semibold text-white/80">Potensi Diselamatkan</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">
            {formatRupiah(draft.summary.writeOffAvoided)}
          </p>
        </div>
        <div className="pos-card p-5">
          <p className="text-xs font-bold text-[#55665e]">Save Rate</p>
          <p className="text-2xl font-extrabold text-[#066839] mt-1 tabular-nums">{draft.summary.saveRate}%</p>
        </div>
        <div className="pos-card p-5">
          <label htmlFor="endsAtTime" className="block text-xs font-bold text-[#55665e] mb-1">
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
            className="pos-input w-full px-3 text-sm font-bold disabled:opacity-60"
          />
        </div>
      </div>

      <section className="pos-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#fcfbf9] border-b border-[#dce3de] text-[#55665e] text-xs font-bold">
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
            <tbody className="divide-y divide-[#e8ede9]">
              {draft.items.map((item) => {
                const belowHpp = item.finalPrice < item.hppUnit;
                return (
                  <tr key={item.id} className="hover:bg-[#f0f3f0]">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        disabled={!editable}
                        onChange={(event) => updateItem(item.id, { selected: event.target.checked })}
                        className="w-4 h-4 accent-[#066839]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#11221a]">{item.productName}</p>
                      <p className="text-xs text-[#55665e]">{item.batchCode} · H-{item.daysToExpiry}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        min={1}
                        max={item.maxQty}
                        disabled={!editable}
                        value={item.qty}
                        onChange={(event) => updateItem(item.id, { qty: Number(event.target.value) })}
                        className="pos-input w-16 px-2 text-right tabular-nums font-semibold"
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
                        className="pos-input w-16 px-2 text-right tabular-nums font-semibold"
                      />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#55665e]">
                      {formatRupiah(item.hppUnit)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-extrabold text-[#066839]">
                      {formatRupiah(item.finalPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded text-xs font-bold ${
                          belowHpp ? "bg-[#f8ecd6] text-[#11221a]" : "bg-[#e6f2ec] text-[#066839]"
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
