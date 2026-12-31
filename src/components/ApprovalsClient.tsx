"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Copy, ExternalLink, Loader2, RefreshCw, Send, Share2, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { APPROVAL_LABELS, formatRupiah } from "@/lib/format";
import { NO_EXPIRY_DAYS } from "@/lib/wib";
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
  const linkDialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [endsAtTime, setEndsAtTime] = useState(initialDraft?.endsAtTime || "21:00");
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reviewUrl, setReviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!draft) {
    return (
      <div className="pos-card p-10 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#11221a]">Belum Ada Draf Promo</h1>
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

  async function copyReviewLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("Gagal menyalin tautan otomatis. Salin manual dari kotak tautan.");
    }
  }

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

  async function handleSubmitOrRegenerate() {
    if (!draft) return;
    setError(null);
    setMessage(null);
    setCopied(false);
    setSubmitting(true);
    try {
      if (editable) {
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
      }

      const response = await fetch(`/api/approvals/${draft.id}/submit`, { method: "POST" });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        reviewUrl?: string;
        status?: ApprovalStatus;
        regenerated?: boolean;
      };
      if (!response.ok) {
        setError(payload.error || "Gagal membuat tautan persetujuan bos.");
        return;
      }
      setDraft({ ...draft, status: payload.status || "PENDING_BOSS" });
      setReviewUrl(payload.reviewUrl || null);
      setMessage(
        payload.regenerated
          ? "Tautan persetujuan baru diterbitkan (tautan lama otomatis tidak berlaku)."
          : "Draf dikirim ke bos. Salin atau buka tautan persetujuan sekali pakai."
      );
      if (payload.reviewUrl) {
        linkDialogRef.current?.showModal();
      }
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  function closeLinkDialog() {
    linkDialogRef.current?.close();
    setReviewUrl(null);
    setCopied(false);
  }

  function updateItem(id: string, patch: Partial<ApprovalDraftData["items"][number]>) {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) => {
              if (item.id !== id) return item;
              const next = { ...item, ...patch };
              if (patch.discountPct !== undefined) {
                next.finalPrice = Math.max(500, Math.round((next.originalPrice * (1 - next.discountPct / 100)) / 500) * 500);
              }
              return next;
            }),
          }
        : prev
    );
  }

  const belowHppCount = draft.items.filter((i) => i.selected && i.finalPrice < i.hppUnit).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
            Guardrail HPP &amp; Persetujuan
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11221a] tracking-tight mt-0.5">
            Approvals &amp; Pengajuan Bos
          </h1>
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
          {draft.status === "PENDING_BOSS" && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitOrRegenerate}
              className="pos-btn-outline px-4 inline-flex items-center gap-2 text-sm cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Buat Ulang Tautan Bos
            </button>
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
                onClick={handleSubmitOrRegenerate}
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
        <div role="alert" className="p-3.5 rounded-xl bg-[#fce8e6] text-sm font-semibold text-[#b3261e]">
          {error}
        </div>
      )}

      {message && (
        <div className="p-4 rounded-xl bg-[#e6f2ec] border border-[#066839]/20 text-sm text-[#066839] flex flex-wrap items-center justify-between gap-3">
          <p className="font-bold">{message}</p>
          {reviewUrl && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyReviewLink(reviewUrl)}
                className="pos-btn-outline px-4 inline-flex items-center gap-1.5 text-xs cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#066839]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Tersalin" : "Salin Tautan Persetujuan"}
              </button>
              <a
                href={reviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pos-btn-teal px-4 inline-flex items-center gap-1.5 text-xs"
              >
                Buka di Tab Baru
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="pos-card-teal p-5">
          <p className="text-xs font-semibold text-white/80">Potensi Diselamatkan</p>
          <p className="text-2xl font-extrabold mt-1 tabular-nums">
            {formatRupiah(draft.summary.writeOffAvoided)}
          </p>
          <p className="text-xs text-white/75 mt-1.5 tabular-nums">
            Save rate {draft.summary.saveRate}%
          </p>
        </div>
        <div className="pos-card p-5">
          <p className="text-xs font-bold text-[#55665e]">Status Guardrail HPP</p>
          <p
            className={`text-xl font-extrabold mt-1.5 ${
              belowHppCount > 0 ? "text-[#b85d34]" : "text-[#066839]"
            }`}
          >
            {belowHppCount > 0 ? `${belowHppCount} SKU Di Bawah HPP` : "Semua Aman di Atas HPP"}
          </p>
          <p className="text-xs text-[#55665e] mt-1">
            {belowHppCount > 0 ? "Wajib konfirmasi override pemilik toko" : "Margin terlindungi di server"}
          </p>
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
            <thead className="bg-[#f0f3f0] border-b border-[#dce3de] text-[#55665e] text-xs font-bold">
              <tr>
                <th className="px-4 py-3">Ikut</th>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Diskon</th>
                <th className="px-4 py-3">Normal &rarr; Promo vs Batas HPP</th>
                <th className="px-4 py-3">Guardrail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8ede9]">
              {draft.items.map((item) => {
                const belowHpp = item.finalPrice < item.hppUnit;
                const diffVsHpp = item.finalPrice - item.hppUnit;
                const isNoExpiry = item.daysToExpiry >= NO_EXPIRY_DAYS;
                return (
                  <tr key={item.id} className="hover:bg-[#f0f3f0]">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        disabled={!editable}
                        onChange={(event) => updateItem(item.id, { selected: event.target.checked })}
                        className="w-4 h-4 accent-[#066839]"
                        aria-label={`Sertakan ${item.productName}`}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#11221a]">{item.productName}</p>
                      <p className="text-xs text-[#55665e]">
                        {item.batchCode} · {isNoExpiry ? "Non-Pangan" : `H-${item.daysToExpiry}`}
                      </p>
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
                    <td className="px-4 py-3 tabular-nums">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="text-[#55665e] line-through">{formatRupiah(item.originalPrice)}</span>
                        <span className="text-[#55665e]">&rarr;</span>
                        <span className="font-extrabold text-[#11221a] text-sm">
                          {formatRupiah(item.finalPrice)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#55665e] mt-0.5">
                        Batas HPP: <strong className="text-[#11221a]">{formatRupiah(item.hppUnit)}</strong>{" "}
                        <span className={belowHpp ? "text-[#b3261e] font-bold" : "text-[#066839] font-semibold"}>
                          ({diffVsHpp >= 0 ? `+${formatRupiah(diffVsHpp)}` : formatRupiah(diffVsHpp)})
                        </span>
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap ${
                          belowHpp
                            ? "bg-[#fce8e6] text-[#b3261e]"
                            : "bg-[#e6f2ec] text-[#066839]"
                        }`}
                      >
                        {belowHpp ? (
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {belowHpp ? "Butuh Persetujuan Bos" : "Aman di atas HPP"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <dialog
        ref={linkDialogRef}
        onCancel={closeLinkDialog}
        className="m-auto w-[min(92vw,520px)] rounded-[18px] bg-[#fcfbf9] text-[#11221a] border border-[rgb(17_34_26/0.12)] p-0 shadow-2xl"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
                Tautan Sekali Pakai · SHA-256
              </p>
              <h2 className="font-display text-xl font-bold text-[#11221a] mt-1">
                Tautan Review Bos Siap Dibagikan
              </h2>
            </div>
            <button
              type="button"
              onClick={closeLinkDialog}
              aria-label="Tutup modal tautan"
              className="min-w-[44px] min-h-[44px] rounded-full hover:bg-[#f0f3f0] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#55665e] leading-relaxed">
            Token mentah hanya ditampilkan sekali ini dan tidak disimpan di database (database hanya menyimpan hash SHA-256). Jika ditutup, gunakan tombol <strong>Buat Ulang Tautan Bos</strong> untuk menerbitkan token baru.
          </p>

          {reviewUrl && (
            <div className="p-3 rounded-xl bg-[#f5f3ee] border border-[#dce3de] font-mono text-xs break-all text-[#11221a]">
              {reviewUrl}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {reviewUrl && (
              <>
                <button
                  type="button"
                  onClick={() => copyReviewLink(reviewUrl)}
                  className="pos-btn-primary flex-1 px-4 inline-flex items-center justify-center gap-2 text-sm cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Tersalin" : "Salin Tautan Persetujuan"}
                </button>
                <a
                  href={reviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pos-btn-outline flex-1 px-4 inline-flex items-center justify-center gap-2 text-sm"
                >
                  Buka di Tab Baru
                  <ExternalLink className="w-4 h-4" />
                </a>
              </>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
