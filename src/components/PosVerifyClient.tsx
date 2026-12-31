"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Search } from "lucide-react";
import { ORDER_STATUS_LABELS, formatRupiah } from "@/lib/format";
import { formatWibDateTime } from "@/lib/wib";
import type { OrderStatus } from "@prisma/client";

interface OrderPreview {
  id: string;
  claimCode: string;
  buyerName: string;
  status: OrderStatus;
  total: number;
  totalSaved: number;
  pickupDeadline: string;
  pickedUpAt: string | null;
  items: Array<{ name: string; qty: number; unitPrice: number }>;
}

export function PosVerifyClient() {
  const [code, setCode] = useState("");
  const [order, setOrder] = useState<OrderPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleLookup(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setOrder(null);
    setLoading(true);
    try {
      const response = await fetch(`/api/pos-verify?claimCode=${encodeURIComponent(code)}`);
      const payload = (await response.json()) as { error?: string; order?: OrderPreview };
      if (!response.ok || !payload.order) {
        setError(payload.error || "Pesanan tidak ditemukan.");
        return;
      }
      setOrder(payload.order);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!order) return;
    setError(null);
    setMessage(null);
    setConfirming(true);
    try {
      const response = await fetch("/api/pos-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claimCode: order.claimCode }),
      });
      const payload = (await response.json()) as { error?: string; status?: OrderStatus };
      if (!response.ok) {
        setError(payload.error || "Gagal mengonfirmasi pengambilan.");
        return;
      }
      setOrder({ ...order, status: "PICKED_UP", pickedUpAt: new Date().toISOString() });
      setMessage(`Pengambilan ${order.claimCode} selesai dikonfirmasi.`);
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#11221a]">Verifikasi Kasir (POS Verify)</h1>
        <p className="text-sm text-[#55665e] mt-0.5">
          Masukkan claimCode dari struk belanja digital pembeli.
        </p>
      </div>

      <form onSubmit={handleLookup} className="pos-card p-4 flex flex-col sm:flex-row gap-3">
        <input
          required
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="STK-7K9P2M"
          className="pos-input flex-1 px-4 font-mono text-base font-extrabold tracking-wider uppercase"
        />
        <button
          type="submit"
          disabled={loading}
          className="pos-btn-primary px-5 inline-flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Cari
        </button>
      </form>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#fce8e6] text-sm font-semibold text-[#b3261e]">
          {error}
        </div>
      )}

      {message && (
        <div className="pos-card border-2 border-[#066839] p-4 flex items-center gap-3 text-sm font-bold text-[#066839]">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {order && (
        <div className="pos-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#dce3de]">
            <div>
              <p className="font-mono text-2xl font-extrabold text-[#066839]">{order.claimCode}</p>
              <p className="text-sm text-[#55665e] mt-0.5">
                Pembeli: <strong className="text-[#11221a]">{order.buyerName}</strong>
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded text-xs font-bold ${
                order.status === "PICKED_UP"
                  ? "bg-[#e6f2ec] text-[#066839]"
                  : "bg-[#f8ecd6] text-[#11221a]"
              }`}
            >
              {ORDER_STATUS_LABELS[order.status]}
            </span>
          </div>

          <div className="space-y-1.5 text-sm">
            {order.items.map((item) => (
              <div key={item.name} className="flex justify-between">
                <span>{item.name} x {item.qty}</span>
                <span className="font-bold tabular-nums">{formatRupiah(item.unitPrice * item.qty)}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#dce3de] flex justify-between text-base font-extrabold text-[#11221a]">
            <span>Total Dibayar</span>
            <span>{formatRupiah(order.total)}</span>
          </div>

          <p className="text-xs text-[#55665e]">
            Batas ambil: {formatWibDateTime(new Date(order.pickupDeadline))}
          </p>

          <button
            type="button"
            disabled={order.status !== "CLAIMED" || confirming}
            onClick={handleConfirm}
            className="pos-btn-teal w-full inline-flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-45"
          >
            {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Konfirmasi Pengambilan
          </button>
        </div>
      )}
    </div>
  );
}
