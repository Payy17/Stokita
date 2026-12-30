"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, X } from "lucide-react";
import { CATEGORY_LABELS, formatRupiah } from "@/lib/format";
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
  if (daysLeft < 0) return { label: "Kedaluwarsa", className: "bg-[#fce8e6] text-[#b3261e]" };
  if (daysLeft === 0) return { label: "Hari terakhir", className: "bg-[#fce8e6] text-[#b3261e]" };
  if (daysLeft <= 3) return { label: `Mendesak (${daysLeft}h)`, className: "bg-[#fff4d6] text-[#17201f]" };
  if (daysLeft <= 7) return { label: `Segera habiskan (${daysLeft}h)`, className: "bg-[#e3f1ef] text-[#0b6b66]" };
  return { label: "Normal", className: "bg-[#f1f1ed] text-[#566260]" };
}

export function InventoryClient({ initialProducts }: { initialProducts: InventoryProduct[] }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [products, setProducts] = useState(initialProducts);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [productId, setProductId] = useState(initialProducts[0]?.id || "");
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState<Category>("ROTI_PASTRY");
  const [unit, setUnit] = useState("pcs");
  const [basePrice, setBasePrice] = useState(20000);
  const [hpp, setHpp] = useState(12000);
  const [batchCode, setBatchCode] = useState("");
  const [qty, setQty] = useState(10);
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
    );
  }, [products, query]);

  async function refreshList() {
    const response = await fetch("/api/inventory");
    if (!response.ok) return;
    const payload = (await response.json()) as { products: InventoryProduct[] };
    setProducts(payload.products);
    if (!productId && payload.products[0]) setProductId(payload.products[0].id);
    router.refresh();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const body =
        mode === "new"
          ? {
              mode: "new",
              name: productName,
              category,
              unit,
              basePrice: Number(basePrice),
              hpp: Number(hpp),
              batchCode: batchCode.trim() || undefined,
              qty: Number(qty),
              expiresAt,
            }
          : { productId, batchCode, qty: Number(qty), expiresAt };

      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(payload.error || "Gagal menyimpan data.");
        return;
      }
      setProductName("");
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#17201f]">Produk &amp; Batch Stok</h1>
          <p className="text-sm text-[#566260] mt-0.5">
            {products.length} produk aktif beserta sisa hari kedaluwarsa (WIB).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setMode("new");
            dialogRef.current?.showModal();
          }}
          className="pos-btn-primary px-5 inline-flex items-center justify-center gap-2 text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#566260] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari nama produk atau SKU..."
          className="pos-input w-full pl-10 pr-4 text-sm"
        />
      </div>

      <div className="grid gap-4">
        {filteredProducts.map((product) => (
          <div key={product.id} className="pos-card overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[#dcdcd6] flex flex-wrap items-center justify-between gap-3 bg-[#fafaf8]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#0b6b66] text-white font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                  {product.sku.slice(0, 2)}
                </div>
                <div>
                  <p className="font-bold text-[#17201f]">{product.name}</p>
                  <p className="text-xs text-[#566260]">
                    {product.sku} · {CATEGORY_LABELS[product.category]} · Terjual 7h: {product.unitsSold7d} {product.unit}
                  </p>
                </div>
              </div>
              <div className="text-right text-xs">
                <p className="text-[#566260]">HPP: <strong className="text-[#17201f]">{formatRupiah(product.hpp)}</strong></p>
                <p className="text-[#0b6b66]">Harga Normal: <strong>{formatRupiah(product.basePrice)}</strong></p>
              </div>
            </div>

            <div className="divide-y divide-[#ecece8]">
              {product.batches.map((batch) => {
                const badge = expiryBadge(batch.daysToExpiry);
                return (
                  <div
                    key={batch.id}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm hover:bg-[#f7f7f4]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold bg-[#f1f1ed] px-2.5 py-1 rounded border border-[#dcdcd6]">
                        {batch.batchCode}
                      </span>
                      <span className={`px-2.5 py-1 rounded text-xs font-bold ${badge.className}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(batch.id, batch.qty - 1)}
                        className="w-10 h-10 rounded-lg border border-[#dcdcd6] font-bold hover:border-[#0b6b66] cursor-pointer"
                        aria-label="Kurangi stok"
                      >
                        -
                      </button>
                      <span className="w-20 text-center tabular-nums font-bold text-[#17201f]">
                        {batch.qty} {product.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQtyChange(batch.id, batch.qty + 1)}
                        className="w-10 h-10 rounded-lg border border-[#dcdcd6] font-bold hover:border-[#0b6b66] cursor-pointer"
                        aria-label="Tambah stok"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <dialog ref={dialogRef} className="m-auto w-full max-w-md p-0 pos-card">
        <div className="px-5 py-4 border-b border-[#dcdcd6] flex items-center justify-between">
          <h2 className="font-extrabold text-[#17201f]">
            {mode === "new" ? "Tambah Produk Baru" : "Tambah Batch ke Produk Ada"}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg hover:bg-[#f1f1ed] cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#f1f1ed] rounded-lg">
            <button
              type="button"
              onClick={() => setMode("new")}
              className={`py-2 rounded-md text-xs font-bold cursor-pointer ${
                mode === "new" ? "bg-white text-[#0b6b66] shadow-xs" : "text-[#566260]"
              }`}
            >
              Produk Baru
            </button>
            <button
              type="button"
              onClick={() => setMode("existing")}
              className={`py-2 rounded-md text-xs font-bold cursor-pointer ${
                mode === "existing" ? "bg-white text-[#0b6b66] shadow-xs" : "text-[#566260]"
              }`}
            >
              Batch Produk Ada
            </button>
          </div>

          {mode === "new" ? (
            <>
              <div>
                <label className="block text-xs font-bold text-[#566260] mb-1">Nama Produk</label>
                <input
                  required
                  value={productName}
                  onChange={(event) => setProductName(event.target.value)}
                  placeholder="Contoh: Susu Segar 1L"
                  className="pos-input w-full px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#566260] mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value as Category)}
                    className="pos-input w-full px-3 text-sm"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#566260] mb-1">Satuan</label>
                  <input
                    required
                    value={unit}
                    onChange={(event) => setUnit(event.target.value)}
                    placeholder="pcs / box / botol"
                    className="pos-input w-full px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#566260] mb-1">HPP (Modal)</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={hpp}
                    onChange={(event) => setHpp(Number(event.target.value))}
                    className="pos-input w-full px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#566260] mb-1">Harga Normal</label>
                  <input
                    type="number"
                    min={500}
                    required
                    value={basePrice}
                    onChange={(event) => setBasePrice(Number(event.target.value))}
                    className="pos-input w-full px-3 text-sm"
                  />
                </div>
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-bold text-[#566260] mb-1">Pilih Produk</label>
              <select
                value={productId}
                onChange={(event) => setProductId(event.target.value)}
                className="pos-input w-full px-3 text-sm"
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({product.sku})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#566260] mb-1">
              Kode Batch {mode === "new" ? "(opsional)" : ""}
            </label>
            <input
              required={mode === "existing"}
              value={batchCode}
              onChange={(event) => setBatchCode(event.target.value)}
              placeholder={mode === "new" ? "Otomatis jika dikosongkan" : "CB-2612C"}
              className="pos-input w-full px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#566260] mb-1">Jumlah Stok</label>
              <input
                type="number"
                min={1}
                required
                value={qty}
                onChange={(event) => setQty(Number(event.target.value))}
                className="pos-input w-full px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#566260] mb-1">Kedaluwarsa</label>
              <input
                type="date"
                required
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
                className="pos-input w-full px-3 text-sm"
              />
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-[#b3261e] bg-[#fce8e6] p-2.5 rounded-lg">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="pos-btn-primary w-full text-sm cursor-pointer disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : mode === "new" ? "Simpan Produk & Batch" : "Simpan Batch"}
          </button>
        </form>
      </dialog>
    </div>
  );
}
