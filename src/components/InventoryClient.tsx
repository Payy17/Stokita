"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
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
    expiresAt: string | null;
    daysToExpiry: number;
  }>;
}

function expiryBadge(daysLeft: number): { label: string; className: string } {
  if (daysLeft >= 999) return { label: "Non-Pangan / Overstock", className: "bg-[#f5f3ee] text-[#55665e]" };
  if (daysLeft < 0) return { label: "Kedaluwarsa", className: "bg-[#fce8e6] text-[#b3261e]" };
  if (daysLeft === 0) return { label: "Hari terakhir", className: "bg-[#fce8e6] text-[#b3261e]" };
  if (daysLeft <= 3) return { label: `Mendesak (${daysLeft}h)`, className: "bg-[#f8ecd6] text-[#11221a]" };
  if (daysLeft <= 7) return { label: `Segera habiskan (${daysLeft}h)`, className: "bg-[#e6f2ec] text-[#066839]" };
  return { label: "Normal", className: "bg-[#f5f3ee] text-[#55665e]" };
}

export function InventoryClient({ initialProducts }: { initialProducts: InventoryProduct[] }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const [products, setProducts] = useState(initialProducts);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [productId, setProductId] = useState(initialProducts[0]?.id || "");
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState<Category>("KEBUTUHAN_HARIAN");
  const [unit, setUnit] = useState("pcs");
  const [basePrice, setBasePrice] = useState(20000);
  const [hpp, setHpp] = useState(12000);
  const [batchCode, setBatchCode] = useState("");
  const [qty, setQty] = useState(10);
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<InventoryProduct | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState<Category>("KEBUTUHAN_HARIAN");
  const [editUnit, setEditUnit] = useState("pcs");
  const [editHpp, setEditHpp] = useState(0);
  const [editBasePrice, setEditBasePrice] = useState(0);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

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

  function openEditModal(product: InventoryProduct) {
    setEditing(product);
    setEditName(product.name);
    setEditCategory(product.category);
    setEditUnit(product.unit);
    setEditHpp(product.hpp);
    setEditBasePrice(product.basePrice);
    setEditError(null);
    editDialogRef.current?.showModal();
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

  async function handleSaveProduct(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setEditError(null);
    setEditSaving(true);
    try {
      const response = await fetch(`/api/inventory/products/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          category: editCategory,
          unit: editUnit,
          hpp: Number(editHpp),
          basePrice: Number(editBasePrice),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setEditError(payload.error || "Gagal memperbarui produk.");
        return;
      }
      editDialogRef.current?.close();
      await refreshList();
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDeleteProduct() {
    if (!editing) return;
    if (!window.confirm(`Hapus produk "${editing.name}" beserta seluruh batch-nya?`)) return;
    setEditSaving(true);
    try {
      const response = await fetch(`/api/inventory/products/${editing.id}`, { method: "DELETE" });
      if (!response.ok) {
        setEditError("Gagal menghapus produk.");
        return;
      }
      editDialogRef.current?.close();
      await refreshList();
    } finally {
      setEditSaving(false);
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

  async function handleDeleteBatch(batchId: string, code: string) {
    if (!window.confirm(`Hapus batch ${code}?`)) return;
    const response = await fetch(`/api/inventory/${batchId}`, { method: "DELETE" });
    if (response.ok) await refreshList();
  }

  async function handleClearAllProducts() {
    if (!window.confirm("Hapus SEMUA produk, batch, draf promo, dan pesanan?")) return;
    if (!window.confirm("Yakin hapus permanen seluruh katalog produk?")) return;
    const response = await fetch("/api/inventory/clear", { method: "DELETE" });
    if (response.ok) {
      setProducts([]);
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#11221a]">Produk &amp; Batch Stok</h1>
          <p className="text-sm text-[#55665e] mt-0.5">
            {products.length} produk aktif. Klik nama produk untuk edit atau hapus.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {products.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllProducts}
              className="px-4 min-h-[44px] rounded-lg border border-[#f5c2c0] bg-[#fce8e6] text-[#b3261e] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Hapus Semua
            </button>
          )}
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
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#55665e] absolute left-3.5 top-1/2 -translate-y-1/2" />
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
            <button
              type="button"
              onClick={() => openEditModal(product)}
              className="w-full text-left px-4 py-3.5 border-b border-[#dce3de] flex flex-wrap items-center justify-between gap-3 bg-[#fcfbf9] hover:bg-[#e6f2ec]/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#162e22] text-white font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                  {product.sku.slice(0, 2)}
                </div>
                <div>
                  <p className="font-bold text-[#11221a] inline-flex items-center gap-1.5">
                    {product.name}
                    <Pencil className="w-3.5 h-3.5 text-[#55665e]" />
                  </p>
                  <p className="text-xs text-[#55665e]">
                    {product.sku} · {CATEGORY_LABELS[product.category]} · Terjual 7h: {product.unitsSold7d} {product.unit}
                  </p>
                </div>
              </div>
              <div className="text-right text-xs">
                <p className="text-[#55665e]">HPP: <strong className="text-[#11221a]">{formatRupiah(product.hpp)}</strong></p>
                <p className="text-[#066839]">Harga Normal: <strong>{formatRupiah(product.basePrice)}</strong></p>
              </div>
            </button>

            <div className="divide-y divide-[#e8ede9]">
              {product.batches.length === 0 ? (
                <p className="px-4 py-3 text-xs text-[#55665e]">Belum ada batch stok.</p>
              ) : (
                product.batches.map((batch) => {
                  const badge = expiryBadge(batch.daysToExpiry);
                  return (
                    <div
                      key={batch.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm hover:bg-[#f0f3f0]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold bg-[#f5f3ee] px-2.5 py-1 rounded border border-[#dce3de]">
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
                          className="w-9 h-9 rounded-lg border border-[#dce3de] font-bold hover:border-[#066839] cursor-pointer"
                          aria-label="Kurangi stok"
                        >
                          -
                        </button>
                        <span className="w-20 text-center tabular-nums font-bold text-[#11221a]">
                          {batch.qty} {product.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(batch.id, batch.qty + 1)}
                          className="w-9 h-9 rounded-lg border border-[#dce3de] font-bold hover:border-[#066839] cursor-pointer"
                          aria-label="Tambah stok"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBatch(batch.id, batch.batchCode)}
                          className="w-9 h-9 rounded-lg border border-[#f5c2c0] bg-[#fce8e6] text-[#b3261e] flex items-center justify-center hover:bg-[#f9d7d4] cursor-pointer"
                          aria-label="Hapus batch"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ))}
      </div>

      <dialog ref={dialogRef} className="m-auto w-full max-w-md p-0 pos-card">
        <div className="px-5 py-4 border-b border-[#dce3de] flex items-center justify-between">
          <h2 className="font-extrabold text-[#11221a]">
            {mode === "new" ? "Tambah Produk Baru" : "Tambah Batch ke Produk Ada"}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg hover:bg-[#f5f3ee] cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#f5f3ee] rounded-lg">
            <button
              type="button"
              onClick={() => setMode("new")}
              className={`py-2 rounded-md text-xs font-bold cursor-pointer ${
                mode === "new" ? "bg-white text-[#066839] shadow-xs" : "text-[#55665e]"
              }`}
            >
              Produk Baru
            </button>
            <button
              type="button"
              onClick={() => setMode("existing")}
              className={`py-2 rounded-md text-xs font-bold cursor-pointer ${
                mode === "existing" ? "bg-white text-[#066839] shadow-xs" : "text-[#55665e]"
              }`}
            >
              Batch Produk Ada
            </button>
          </div>

          {mode === "new" ? (
            <>
              <div>
                <label className="block text-xs font-bold text-[#55665e] mb-1">Nama Produk</label>
                <input
                  required
                  value={productName}
                  onChange={(event) => setProductName(event.target.value)}
                  placeholder="Contoh: Minyak Goreng 2L"
                  className="pos-input w-full px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#55665e] mb-1">Kategori</label>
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
                  <label className="block text-xs font-bold text-[#55665e] mb-1">Satuan</label>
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
                  <label className="block text-xs font-bold text-[#55665e] mb-1">HPP (Modal)</label>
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
                  <label className="block text-xs font-bold text-[#55665e] mb-1">Harga Normal</label>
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
              <label className="block text-xs font-bold text-[#55665e] mb-1">Pilih Produk</label>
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
            <label className="block text-xs font-bold text-[#55665e] mb-1">
              Kode Batch {mode === "new" ? "(opsional)" : ""}
            </label>
            <input
              required={mode === "existing"}
              value={batchCode}
              onChange={(event) => setBatchCode(event.target.value)}
              placeholder={mode === "new" ? "Otomatis jika dikosongkan" : "KH-2612C"}
              className="pos-input w-full px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#55665e] mb-1">Jumlah Stok</label>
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
              <label className="block text-xs font-bold text-[#55665e] mb-1">Kedaluwarsa</label>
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

      <dialog ref={editDialogRef} className="m-auto w-full max-w-md p-0 pos-card">
        <div className="px-5 py-4 border-b border-[#dce3de] flex items-center justify-between">
          <h2 className="font-extrabold text-[#11221a]">Edit Produk</h2>
          <button
            type="button"
            onClick={() => editDialogRef.current?.close()}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg hover:bg-[#f5f3ee] cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSaveProduct} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#55665e] mb-1">Nama Produk</label>
            <input
              required
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
              className="pos-input w-full px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#55665e] mb-1">Kategori</label>
              <select
                value={editCategory}
                onChange={(event) => setEditCategory(event.target.value as Category)}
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
              <label className="block text-xs font-bold text-[#55665e] mb-1">Satuan</label>
              <input
                required
                value={editUnit}
                onChange={(event) => setEditUnit(event.target.value)}
                className="pos-input w-full px-3 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#55665e] mb-1">HPP (Modal)</label>
              <input
                type="number"
                min={100}
                required
                value={editHpp}
                onChange={(event) => setEditHpp(Number(event.target.value))}
                className="pos-input w-full px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#55665e] mb-1">Harga Normal</label>
              <input
                type="number"
                min={500}
                required
                value={editBasePrice}
                onChange={(event) => setEditBasePrice(Number(event.target.value))}
                className="pos-input w-full px-3 text-sm"
              />
            </div>
          </div>
          {editError && <p className="text-xs font-semibold text-[#b3261e] bg-[#fce8e6] p-2.5 rounded-lg">{editError}</p>}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              disabled={editSaving}
              onClick={handleDeleteProduct}
              className="px-4 min-h-[44px] rounded-lg border border-[#f5c2c0] bg-[#fce8e6] text-[#b3261e] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Trash2 className="w-4 h-4" />
              Hapus
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="pos-btn-primary flex-1 text-sm cursor-pointer disabled:opacity-60"
            >
              {editSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
