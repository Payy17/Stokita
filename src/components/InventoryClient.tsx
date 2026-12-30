"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { CATEGORY_LABELS, formatRupiah } from "@/lib/format";
import { StockBox3D } from "@/components/BakeryArt";
import type { Category } from "@prisma/client";

export interface InventoryProduct {
  id: string;
  sku: string;
  name: string;
  category: Category;
  unit: string;
  basePrice: number;
  hpp: number;
  unitsSold7d: number;
  batches: Array<{
    id: string;
    batchCode: string;
    qty: number;
    expiresAt: string;
    daysToExpiry: number;
  }>;
}

function expiryBadge(daysLeft: number): { label: string; className: string } {
  if (daysLeft <= 0) return { label: "Expired", className: "bg-red-100 text-red-800" };
  if (daysLeft === 1) return { label: "H-1", className: "clay-pill-peach" };
  if (daysLeft <= 3) return { label: `H-${daysLeft}`, className: "clay-pill-butter" };
  return { label: "Aman", className: "clay-pill-mint" };
}

export function InventoryClient({ initialProducts }: { initialProducts: InventoryProduct[] }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [products, setProducts] = useState(initialProducts);
  const [productId, setProductId] = useState(initialProducts[0]?.id || "");
  const [batchCode, setBatchCode] = useState("");
  const [qty, setQty] = useState(10);
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function refreshList() {
    const response = await fetch("/api/inventory");
    if (!response.ok) return;
    const payload = (await response.json()) as { products: InventoryProduct[] };
    setProducts(payload.products);
    router.refresh();
  }

  async function handleCreateBatch(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, batchCode, qty: Number(qty), expiresAt }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error || "Gagal menyimpan batch.");
        return;
      }
      setBatchCode("");
      setQty(10);
      setExpiresAt("");
      dialogRef.current?.close();
      await refreshList();
    } finally {
      setSaving(false);
    }
  }

  async function handleQtyChange(batchId: string, nextQty: number) {
    if (nextQty < 0) return;
    const response = await fetch(`/api/inventory/${batchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qty: nextQty }),
    });
    if (response.ok) await refreshList();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#ecfdf5] flex items-center justify-center shrink-0">
            <StockBox3D className="w-9 h-9" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#064e3b]">Inventaris Batch</h1>
            <p className="text-sm text-[#374151]">
              {products.length} SKU aktif beserta masa simpan (WIB)
            </p>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full clay-btn-primary text-sm font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Batch
        </motion.button>
      </div>

      <div className="grid gap-4">
        {products.map((product, idx) => (
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: Math.min(idx * 0.03, 0.25) }}
            className="clay-card rounded-3xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-emerald-100/80 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-extrabold text-[#064e3b]">{product.name}</p>
                <p className="text-xs text-[#374151]">
                  {product.sku} · {CATEGORY_LABELS[product.category]} · Laku 7h: {product.unitsSold7d} {product.unit}
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="text-[#374151]">HPP: <span className="font-bold">{formatRupiah(product.hpp)}</span></p>
                <p className="text-[#059669]">Harga: <span className="font-extrabold">{formatRupiah(product.basePrice)}</span></p>
              </div>
            </div>

            <div className="divide-y divide-emerald-50">
              {product.batches.map((batch) => {
                const badge = expiryBadge(batch.daysToExpiry);
                return (
                  <div
                    key={batch.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm hover:bg-[#fef9c3]/25 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold bg-[#fffdf8] px-2.5 py-1 rounded-xl border border-emerald-100">
                        {batch.batchCode}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${badge.className}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(batch.id, batch.qty - 1)}
                        className="w-8 h-8 rounded-full clay-btn-soft font-bold cursor-pointer active:scale-95"
                      >
                        -
                      </button>
                      <span className="w-16 text-center tabular-nums font-extrabold text-[#064e3b]">
                        {batch.qty} {product.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQtyChange(batch.id, batch.qty + 1)}
                        className="w-8 h-8 rounded-full clay-btn-primary font-bold cursor-pointer active:scale-95"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>

      <dialog ref={dialogRef} className="m-auto w-full max-w-md rounded-3xl p-0 clay-card">
        <div className="px-5 py-4 border-b border-emerald-100 flex items-center justify-between">
          <h2 className="font-extrabold text-[#064e3b]">Tambah Batch Baru</h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="p-1.5 rounded-xl hover:bg-[#ecfdf5] cursor-pointer"
          >
            <X className="w-4 h-4 text-[#064e3b]" />
          </button>
        </div>
        <form onSubmit={handleCreateBatch} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#374151] mb-1">Produk</label>
            <select
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
              className="clay-input w-full px-3.5 py-2.5 rounded-2xl text-sm focus:outline-none"
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#374151] mb-1">Kode Batch</label>
            <input
              required
              value={batchCode}
              onChange={(event) => setBatchCode(event.target.value)}
              placeholder="CB-2612C"
              className="clay-input w-full px-3.5 py-2.5 rounded-2xl text-sm focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#374151] mb-1">Jumlah Stok</label>
              <input
                type="number"
                min={1}
                required
                value={qty}
                onChange={(event) => setQty(Number(event.target.value))}
                className="clay-input w-full px-3.5 py-2.5 rounded-2xl text-sm focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#374151] mb-1">Kedaluwarsa</label>
              <input
                type="date"
                required
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
                className="clay-input w-full px-3.5 py-2.5 rounded-2xl text-sm focus:outline-none"
              />
            </div>
          </div>
          {error && <p className="text-xs font-semibold text-[#9a3412] bg-[#ffedd5] p-2.5 rounded-2xl">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-full clay-btn-primary text-sm font-bold disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Menyimpan..." : "Simpan Batch"}
          </button>
        </form>
      </dialog>
    </div>
  );
}
