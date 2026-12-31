"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardPaste, Clock, Loader2, Search } from "lucide-react";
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

interface PendingOrderItem {
  id: string;
  claimCode: string;
  buyerName: string;
  total: number;
  itemCount: number;
  pickupDeadline: string;
}

export function PosVerifyClient() {
  const [code, setCode] = useState("");
  const [order, setOrder] = useState<OrderPreview | null>(null);
  const [pendingOrders, setPendingOrders] = useState<PendingOrderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadPending = useCallback(async () => {
    try {
      const response = await fetch("/api/pos-verify?recent=1", { cache: "no-store" });
      if (!response.ok) return;
      const payload = (await response.json()) as { orders?: PendingOrderItem[] };
      if (payload.orders) setPendingOrders(payload.orders);
    } catch {}
  }, []);

  const lookupCode = useCallback(async (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) return;
    setCode(clean);
    setError(null);
    setMessage(null);
    setOrder(null);
    setLoading(true);
    try {
      const response = await fetch(`/api/pos-verify?claimCode=${encodeURIComponent(clean)}`);
      const payload = (await response.json().catch(() => ({}))) as { error?: string; order?: OrderPreview };
      if (!response.ok || !payload.order) {
        setError(payload.error || "Pesanan tidak ditemukan.");
        return;
      }
      setOrder(payload.order);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
    const initialCode = new URLSearchParams(window.location.search).get("code");
    if (initialCode) lookupCode(initialCode);
  }, [loadPending, lookupCode]);

  async function handleLookup(event: React.FormEvent) {
    event.preventDefault();
    await lookupCode(code);
  }

  async function handlePaste() {
    setError(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        await lookupCode(text);
      }
    } catch {
      setError("Izin clipboard ditolak browser. Tempel kode secara manual (Ctrl+V).");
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
      const payload = (await response.json().catch(() => ({}))) as { error?: string; status?: OrderStatus };
      if (!response.ok) {
        setError(payload.error || "Gagal mengonfirmasi pengambilan.");
        return;
      }
      setOrder({ ...order, status: "PICKED_UP", pickedUpAt: new Date().toISOString() });
      setMessage(`Pengambilan ${order.claimCode} selesai dikonfirmasi.`);
      loadPending();
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
          Penebusan O2O Kasir
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#11221a] tracking-tight mt-0.5">
          Verifikasi Kasir (POS Verify)
        </h1>
        <p className="text-sm text-[#55665e] mt-0.5">
          Tempel kode klaim dari struk pembeli atau pilih langsung dari antrean klaim aktif.
        </p>
      </div>

      <form onSubmit={handleLookup} className="pos-card p-4 flex flex-col sm:flex-row gap-2.5">
        <input
          required
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="STK-7K9P2M"
          className="pos-input flex-1 px-4 font-mono text-base font-extrabold tracking-wider uppercase"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handlePaste}
            className="pos-btn-outline px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
          >
            <ClipboardPaste className="w-4 h-4" />
            Tempel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="pos-btn-primary flex-1 sm:flex-none px-5 inline-flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Cari
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-[#fce8e6] text-sm font-semibold text-[#b3261e]">
          {error}
        </div>
      )}

      {message && (
        <div className="pos-card border border-[#066839] bg-[#e6f2ec] p-4 flex items-center gap-3 text-sm font-bold text-[#066839]">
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

          <div className="pt-3 border-t border-[#dce3de] flex justify-between text-base font-extrabold text-[#11221a] tabular-nums">
            <span>Total Dibayar</span>
            <span>{formatRupiah(order.total)}</span>
          </div>

          <p className="text-xs text-[#55665e] tabular-nums">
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

      <section className="pos-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#11221a] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#066839]" />
            Antrean Klaim Aktif ({pendingOrders.length})
          </h2>
          <button
            type="button"
            onClick={loadPending}
            className="text-xs font-bold text-[#066839] hover:underline cursor-pointer"
          >
            Segarkan
          </button>
        </div>

        {pendingOrders.length === 0 ? (
          <p className="text-xs text-[#55665e]">
            Belum ada pesanan menunggu pengambilan. Klaim produk di /store untuk menguji verifikasi kasir.
          </p>
        ) : (
          <div className="divide-y divide-[#e8ede9]">
            {pendingOrders.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => lookupCode(item.claimCode)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#f0f3f0] px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm font-extrabold text-[#066839]">{item.claimCode}</p>
                  <p className="text-xs text-[#55665e] truncate">
                    {item.buyerName} · {item.itemCount} unit · {formatRupiah(item.total)}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-bold text-[#11221a] bg-[#f8ecd6] px-2.5 py-1 rounded">
                  Verifikasi
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
