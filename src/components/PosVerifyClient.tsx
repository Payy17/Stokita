"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, QrCode, Search } from "lucide-react";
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
    <div className="max-w-xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-2xl clay-pill-mint flex items-center justify-center mx-auto">
          <QrCode className="w-7 h-7" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#064e3b]">Verifikasi Kasir</h1>
        <p className="text-sm text-[#374151]">
          Masukkan claimCode dari struk belanja digital pembeli.
        </p>
      </div>

      <form onSubmit={handleLookup} className="clay-card rounded-3xl p-5 flex flex-col sm:flex-row gap-3">
        <input
          required
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="STK-7K9P2M"
          className="clay-input flex-1 px-4 py-3.5 rounded-2xl font-mono text-lg font-extrabold tracking-widest uppercase text-center sm:text-left text-[#064e3b] focus:outline-none"
        />
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full clay-btn-primary text-sm font-bold disabled:opacity-60 cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Cari
        </motion.button>
      </form>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-3.5 rounded-2xl bg-[#ffedd5] text-sm font-semibold text-[#9a3412] text-center"
          >
            {error}
          </motion.div>
        )}

        {message && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 20 }}
            className="clay-card rounded-3xl p-6 text-center space-y-2 border-2 border-[#10b981]"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 16, delay: 0.08 }}
              className="w-14 h-14 rounded-full clay-btn-primary flex items-center justify-center mx-auto"
            >
              <CheckCircle2 className="w-8 h-8" />
            </motion.div>
            <p className="font-extrabold text-[#064e3b]">{message}</p>
          </motion.div>
        )}

        {order && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="clay-card rounded-3xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-emerald-100">
              <div>
                <p className="font-mono text-2xl font-extrabold text-[#064e3b] tracking-wider">
                  {order.claimCode}
                </p>
                <p className="text-sm text-[#374151] mt-0.5">
                  Pembeli: <span className="font-bold text-[#064e3b]">{order.buyerName}</span>
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  order.status === "PICKED_UP" ? "clay-pill-mint" : "clay-pill-butter"
                }`}
              >
                {ORDER_STATUS_LABELS[order.status]}
              </span>
            </div>

            <div className="space-y-2 text-sm">
              {order.items.map((item) => (
                <div key={item.name} className="flex justify-between text-[#374151]">
                  <span>
                    {item.name} x {item.qty}
                  </span>
                  <span className="font-bold text-[#064e3b] tabular-nums">
                    {formatRupiah(item.unitPrice * item.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-emerald-100 flex justify-between text-base font-extrabold text-[#064e3b]">
              <span>Total Dibayar</span>
              <span>{formatRupiah(order.total)}</span>
            </div>

            <p className="text-xs text-[#6b7280]">
              Batas ambil: {formatWibDateTime(new Date(order.pickupDeadline))}
            </p>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              disabled={order.status !== "CLAIMED" || confirming}
              onClick={handleConfirm}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full clay-btn-primary text-sm font-bold disabled:opacity-45 cursor-pointer"
            >
              {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Konfirmasi Pengambilan
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
