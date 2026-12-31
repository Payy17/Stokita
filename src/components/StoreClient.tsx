"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Home,
  LayoutGrid,
  MapPin,
  Milk,
  Minus,
  Navigation,
  Package,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  ShoppingCart,
  X,
} from "lucide-react";
import { CATEGORY_LABELS, CATEGORY_OPTIONS, formatRupiah } from "@/lib/format";
import { formatWibDateTime, formatWibTime } from "@/lib/wib";
import { StokitaLogo } from "@/components/StokitaLogo";
import type { Category } from "@prisma/client";

interface StoreItem {
  id: string;
  productName: string;
  category: Category;
  unit: string;
  originalPrice: number;
  finalPrice: number;
  discountPct: number;
  initialQty: number;
  stockLeft: number;
  daysToExpiry: number;
}

interface StoreSession {
  draftId: string;
  promoDate: string;
  releaseAt: string;
  endsAt: string;
  state: "UPCOMING" | "LIVE" | "CLOSED";
}

interface ReceiptData {
  claimCode: string;
  buyerName: string;
  status?: "CLAIMED" | "PICKED_UP" | "EXPIRED";
  total: number;
  totalSaved: number;
  pickupDeadline: string;
  items: Array<{ name: string; qty: number; unitPrice: number }>;
}

const HISTORY_KEY = "stokita_order_codes_v1";
const STORE_LAT = -7.1566;
const STORE_LNG = 112.6555;
const STORE_ADDRESS = "Toko Utama Stokita · Jl. Veteran No. 12, Gresik, Jawa Timur";
const GOOGLE_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${STORE_LAT},${STORE_LNG}`;
const OSM_EMBED_URL = `https://www.openstreetmap.org/export/embed.html?bbox=${STORE_LNG - 0.012},${STORE_LAT - 0.008},${STORE_LNG + 0.012},${STORE_LAT + 0.008}&layer=mapnik&marker=${STORE_LAT},${STORE_LNG}`;

function readSavedCodes(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveCodeList(codes: string[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(Array.from(new Set(codes)).slice(0, 20)));
  } catch {
    return;
  }
}

const CATEGORY_IMAGE: Record<Category, string> = {
  KEBUTUHAN_HARIAN: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=640&q=80",
  MAKANAN_KEMASAN: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=640&q=80",
  MINUMAN_DAIRY: "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=640&q=80",
  PERAWATAN_RUMAH: "https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=640&q=80",
};

const CATEGORY_ICON: Record<"ALL" | Category, React.ComponentType<{ className?: string }>> = {
  ALL: LayoutGrid,
  KEBUTUHAN_HARIAN: ShoppingBag,
  MAKANAN_KEMASAN: Package,
  MINUMAN_DAIRY: Milk,
  PERAWATAN_RUMAH: Home,
};

type SortKey = "urgent" | "discount" | "cheapest";

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function statusText(daysLeft: number): string {
  if (daysLeft <= 0) return "Hari terakhir";
  if (daysLeft <= 3) return "Mendesak";
  if (daysLeft <= 7) return "Segera habiskan";
  return "Mulai promo";
}

export function StoreClient({
  initialSession,
  initialItems,
}: {
  initialSession: StoreSession | null;
  initialItems: StoreItem[];
}) {
  const [session, setSession] = useState<StoreSession | null>(initialSession);
  const [items, setItems] = useState<StoreItem[]>(initialItems);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"ALL" | Category>("ALL");
  const [sortBy, setSortBy] = useState<SortKey>("urgent");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [buyerName, setBuyerName] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [activeView, setActiveView] = useState<"catalog" | "history" | "maps">("catalog");
  const [history, setHistory] = useState<ReceiptData[]>([]);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const fetchLatest = useCallback(async () => {
    try {
      const response = await fetch("/api/store/products", { cache: "no-store" });
      if (!response.ok) return;
      const payload = (await response.json()) as {
        session: StoreSession | null;
        items: StoreItem[];
      };
      setSession(payload.session);
      setItems(payload.items);
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    const poller = setInterval(() => {
      if (document.visibilityState === "visible") fetchLatest();
    }, 5000);
    return () => clearInterval(poller);
  }, [fetchLatest]);

  const filteredItems = useMemo(() => {
    const list = items.filter((item) => {
      if (item.stockLeft <= 0 || item.daysToExpiry < 0) return false;
      if (category !== "ALL" && item.category !== category) return false;
      if (query.trim()) {
        const needle = query.trim().toLowerCase();
        return (
          item.productName.toLowerCase().includes(needle) ||
          CATEGORY_LABELS[item.category].toLowerCase().includes(needle)
        );
      }
      return true;
    });

    if (sortBy === "discount") return [...list].sort((a, b) => b.discountPct - a.discountPct);
    if (sortBy === "cheapest") return [...list].sort((a, b) => a.finalPrice - b.finalPrice);
    return [...list].sort((a, b) => a.daysToExpiry - b.daysToExpiry || a.stockLeft - b.stockLeft);
  }, [category, items, query, sortBy]);

  const cartLines = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = items.find((item) => item.id === id);
        return product ? { product, qty } : null;
      })
      .filter((line): line is { product: StoreItem; qty: number } => line !== null);
  }, [cart, items]);

  const totalCount = cartLines.reduce((sum, line) => sum + line.qty, 0);
  const totalPay = cartLines.reduce((sum, line) => sum + line.product.finalPrice * line.qty, 0);
  const totalSaved = cartLines.reduce(
    (sum, line) => sum + (line.product.originalPrice - line.product.finalPrice) * line.qty,
    0
  );

  function setCartQty(item: StoreItem, nextQty: number) {
    const clamped = Math.max(0, Math.min(nextQty, item.stockLeft));
    setCart((prev) => ({ ...prev, [item.id]: clamped }));
  }

  const syncHistory = useCallback(async (extraCode?: string) => {
    const saved = readSavedCodes();
    const merged = extraCode ? [extraCode, ...saved] : saved;
    if (extraCode) saveCodeList(merged);
    const unique = Array.from(new Set(merged)).slice(0, 20);
    if (unique.length === 0) return;

    try {
      const response = await fetch(`/api/store/orders?codes=${encodeURIComponent(unique.join(","))}`, {
        cache: "no-store",
      });
      if (!response.ok) return;
      const payload = (await response.json()) as { orders: ReceiptData[] };
      setHistory(payload.orders);
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    syncHistory();
  }, [syncHistory]);

  async function handleLookup(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = lookupCode.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleaned) return;
    setLookupError(null);
    setLookupLoading(true);
    try {
      const response = await fetch(`/api/store/orders?codes=${encodeURIComponent(cleaned)}`, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => ({}))) as { orders?: ReceiptData[] };
      const found = payload.orders?.[0];
      if (!found) {
        setLookupError(`Kode "${cleaned}" tidak ditemukan.`);
        return;
      }
      setReceipt(found);
      setLookupCode("");
      await syncHistory(found.claimCode);
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleCheckout(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setCheckingOut(true);

    try {
      const response = await fetch("/api/store/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerName,
          items: cartLines.map((line) => ({ promoItemId: line.product.id, qty: line.qty })),
        }),
      });
      const payload = (await response.json()) as { error?: string; order?: ReceiptData };
      if (!response.ok || !payload.order) {
        const message =
          response.status === 409
            ? "Stok keburu diklaim pembeli lain saat checkout berlangsung. Silakan sesuaikan jumlah lalu coba lagi."
            : payload.error || "Checkout gagal. Periksa kembali sisa stok.";
        setError(message);
        await fetchLatest();
        return;
      }

      setReceipt(payload.order);
      setCart({});
      setCartOpen(false);
      setBuyerName("");
      setActiveView("history");
      await syncHistory(payload.order.claimCode);
      await fetchLatest();
    } finally {
      setCheckingOut(false);
    }
  }

  const countdownTarget =
    session?.state === "UPCOMING" ? session.releaseAt : session?.state === "LIVE" ? session.endsAt : null;

  return (
    <div className="min-h-screen bg-[#f4efe6] text-[#1c1815]">
      <header className="sticky top-0 z-30 bg-[#fcfbf8] border-b border-[rgb(28_24_21/0.09)]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center">
            <StokitaLogo size="md" />
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView("catalog")}
              className={`hidden sm:inline-flex px-4 min-h-[44px] rounded-full text-xs font-bold items-center cursor-pointer ${
                activeView === "catalog" ? "bg-[#241e1a] text-[#fcfbf8]" : "pos-btn-outline"
              }`}
            >
              Katalog
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView("history");
                syncHistory();
              }}
              className={`inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-xs font-bold cursor-pointer ${
                activeView === "history" ? "bg-[#241e1a] text-[#fcfbf8]" : "pos-btn-outline"
              }`}
            >
              <ReceiptText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Riwayat</span>
              <span>({history.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("maps")}
              className={`inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full text-xs font-bold cursor-pointer ${
                activeView === "maps" ? "bg-[#241e1a] text-[#fcfbf8]" : "pos-btn-outline"
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Maps</span>
            </button>
            <Link
              href="/login"
              className="hidden md:flex pos-btn-outline px-4 items-center text-xs sm:text-sm"
            >
              Staf
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="pos-btn-primary px-4 inline-flex items-center gap-2 text-xs sm:text-sm cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>({totalCount})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full space-y-5">
        {activeView === "maps" ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-[#1c1815]">Lokasi Pengambilan Toko</h1>
                <p className="text-xs sm:text-sm text-[#6b625a] mt-0.5">{STORE_ADDRESS}</p>
              </div>
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="pos-btn-primary px-5 inline-flex items-center gap-2 text-xs sm:text-sm"
              >
                <Navigation className="w-4 h-4" />
                Buka Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="pos-card overflow-hidden">
              <div className="w-full h-[380px] sm:h-[420px] bg-[#f6e7dc]">
                <iframe
                  title="Peta Lokasi Toko Stokita"
                  src={OSM_EMBED_URL}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
              <div className="p-4 grid sm:grid-cols-2 gap-3 text-xs border-t border-[#e4dccf]">
                <p className="text-[#6b625a]">
                  <strong className="text-[#1c1815] block">Jam Pengambilan</strong>
                  Flash Sale harian pukul 16:00 – 21:00 WIB
                </p>
                <p className="text-[#6b625a]">
                  <strong className="text-[#1c1815] block">Cara Pengambilan</strong>
                  Tunjukkan claimCode (STK-...) di kasir utama.
                </p>
              </div>
            </div>
          </section>
        ) : activeView === "history" ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-extrabold text-[#1c1815]">Riwayat Pembelian</h1>
              <button
                type="button"
                onClick={() => syncHistory()}
                className="pos-btn-outline px-4 text-xs cursor-pointer"
              >
                Segarkan Status
              </button>
            </div>

            <form onSubmit={handleLookup} className="pos-card p-4 flex flex-col sm:flex-row gap-2.5">
              <input
                value={lookupCode}
                onChange={(event) => setLookupCode(event.target.value)}
                placeholder="Lacak dengan claimCode, contoh: STK-AB12CD"
                className="pos-input flex-1 px-3.5 text-sm font-mono uppercase"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="pos-btn-teal px-5 text-xs sm:text-sm cursor-pointer disabled:opacity-60"
              >
                {lookupLoading ? "Mencari..." : "Lacak Pesanan"}
              </button>
            </form>

            {lookupError && (
              <p className="text-xs font-semibold text-[#b3261e] bg-[#fce8e6] p-3 rounded-lg">{lookupError}</p>
            )}

            {receipt && (
              <div className="pos-card border-2 border-[#b85d34] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4dccf] pb-3">
                  <div>
                    <p className="text-xs font-bold text-[#b85d34]">Detail Struk Digital</p>
                    <p className="text-base font-extrabold text-[#1c1815]">{receipt.buyerName}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] text-[#6b625a] font-semibold">claimCode Kasir</p>
                    <p className="text-2xl sm:text-3xl font-extrabold font-mono text-[#b85d34]">{receipt.claimCode}</p>
                  </div>
                </div>
                <div className="space-y-1.5 text-sm">
                  {receipt.items.map((line) => (
                    <div key={line.name} className="flex justify-between">
                      <span>{line.name} x {line.qty}</span>
                      <span className="font-bold tabular-nums">{formatRupiah(line.unitPrice * line.qty)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-[#e4dccf] flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-bold text-[#b85d34]">Hemat: {formatRupiah(receipt.totalSaved)}</span>
                  <span className="font-extrabold text-[#1c1815]">Total: {formatRupiah(receipt.total)}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#6b625a]">
                    Batas ambil: {formatWibDateTime(new Date(receipt.pickupDeadline))}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveView("maps")}
                    className="pos-btn-outline px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#b85d34]" />
                    Lokasi Ambil
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {history.length === 0 ? (
                <div className="pos-card p-8 text-center text-sm text-[#6b625a]">
                  Belum ada riwayat pembelian di perangkat ini.
                </div>
              ) : (
                history.map((order) => (
                  <button
                    key={order.claimCode}
                    type="button"
                    onClick={() => setReceipt(order)}
                    className="w-full text-left pos-card p-4 flex items-center justify-between gap-3 hover:border-[#b85d34] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-extrabold text-[#b85d34]">{order.claimCode}</p>
                      <p className="text-xs text-[#6b625a] truncate">
                        {order.buyerName} · {order.items.length} item · {formatRupiah(order.total)}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded text-xs font-bold shrink-0 ${
                        order.status === "PICKED_UP"
                          ? "bg-[#f6e7dc] text-[#b85d34]"
                          : "bg-[#f8ecd6] text-[#1c1815]"
                      }`}
                    >
                      {order.status === "PICKED_UP" ? "Selesai" : "Siap Diambil"}
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>
        ) : (
        <>
        <section className="pos-card-teal p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-white/85 flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              Sesi Flash Sale 16:00 WIB
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">
              {!session
                ? "Belum Ada Sesi Promo Aktif"
                : session.state === "UPCOMING"
                  ? "Promo Dibuka Pukul 16:00 WIB"
                  : session.state === "LIVE"
                    ? "Promo Sedang Berlangsung"
                    : "Sesi Promo Hari Ini Ditutup"}
            </h1>
            {session && (
              <p className="text-xs text-white/80 mt-1">
                Pengambilan: {formatWibTime(new Date(session.releaseAt))} – {formatWibTime(new Date(session.endsAt))}
              </p>
            )}
          </div>
          {countdownTarget && (
            <div className="bg-[#120f0d] border border-white/15 rounded-lg px-4 py-2.5 text-center self-start sm:self-auto">
              <p className="text-[10px] text-white/80 uppercase tracking-wider font-semibold">
                {session?.state === "UPCOMING" ? "Buka dalam" : "Tutup dalam"}
              </p>
              <p className="text-2xl font-extrabold font-mono tracking-wider tabular-nums">
                {formatCountdown(countdownTarget, nowMs)}
              </p>
            </div>
          )}
        </section>

        {receipt && (
          <section className="pos-card border-2 border-[#b85d34] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4dccf] pb-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-[#b85d34]" />
                <div>
                  <p className="text-xs font-bold text-[#b85d34]">Struk Belanja Digital</p>
                  <p className="text-base font-extrabold text-[#1c1815]">{receipt.buyerName}</p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-[11px] text-[#6b625a] font-semibold">claimCode Kasir</p>
                <p className="text-3xl font-extrabold font-mono tracking-widest text-[#b85d34]">
                  {receipt.claimCode}
                </p>
              </div>
            </div>
            <div className="space-y-1.5 text-sm">
              {receipt.items.map((line) => (
                <div key={line.name} className="flex justify-between">
                  <span>{line.name} x {line.qty}</span>
                  <span className="font-bold tabular-nums">{formatRupiah(line.unitPrice * line.qty)}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-[#e4dccf] flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-bold text-[#b85d34]">Hemat: {formatRupiah(receipt.totalSaved)}</span>
              <span className="font-extrabold text-[#1c1815]">Total Bayar: {formatRupiah(receipt.total)}</span>
            </div>
            <p className="text-xs text-[#6b625a]">
              Batas pengambilan: {formatWibDateTime(new Date(receipt.pickupDeadline))}.
            </p>
          </section>
        )}

        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-[#6b625a] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari produk..."
                className="pos-input w-full pl-10 pr-3 text-sm"
              />
            </div>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortKey)}
              aria-label="Urutkan produk"
              className="pos-input sm:w-48 px-3 text-sm font-medium"
            >
              <option value="urgent">Paling mendesak</option>
              <option value="discount">Diskon terbesar</option>
              <option value="cheapest">Harga termurah</option>
            </select>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {CATEGORY_OPTIONS.map((option) => {
              const Icon = CATEGORY_ICON[option.value];
              const count =
                option.value === "ALL"
                  ? items.length
                  : items.filter((entry) => entry.category === option.value).length;
              const active = category === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCategory(option.value)}
                  className={`shrink-0 min-h-[44px] px-4 py-2 rounded-full border inline-flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#241e1a] border-[#241e1a] text-[#fcfbf8]"
                      : "bg-[#fcfbf8] border-[rgb(28_24_21/0.09)] text-[#1c1815] hover:border-[#b85d34]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="whitespace-nowrap">{option.label}</span>
                  <span className={`tabular-nums ${active ? "text-[#dfb15b]" : "text-[#6b625a]"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {filteredItems.length === 0 ? (
          <section className="pos-card p-10 text-center space-y-3">
            <h2 className="text-lg font-extrabold text-[#1c1815]">
              Belum ada produk promo yang tersedia
            </h2>
            <p className="text-sm text-[#6b625a]">
              Produk akan tampil setelah draf diskon disetujui pemilik toko untuk sesi 16:00 WIB.
            </p>
            <button
              type="button"
              onClick={fetchLatest}
              className="pos-btn-outline px-5 text-sm cursor-pointer"
            >
              Muat Ulang Katalog
            </button>
          </section>
        ) : (
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}
          >
            {filteredItems.map((item) => {
              const inCart = cart[item.id] || 0;
              const status = statusText(item.daysToExpiry);

              return (
                <article key={item.id} className="pos-card overflow-hidden flex flex-col">
                  <div className="relative h-36 bg-[#f6e7dc]">
                    <img
                      src={CATEGORY_IMAGE[item.category]}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                    {item.discountPct > 0 && (
                      <span
                        className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded text-xs font-extrabold ${
                          item.discountPct >= 40
                            ? "bg-[#b3261e] text-white"
                            : "bg-[#dfb15b] text-[#1c1815]"
                        }`}
                      >
                        -{item.discountPct}%
                      </span>
                    )}
                    <span
                      className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-bold ${
                        item.daysToExpiry <= 1
                          ? "bg-[#fce8e6] text-[#b3261e]"
                          : item.daysToExpiry <= 3
                            ? "bg-[#f8ecd6] text-[#1c1815]"
                            : "bg-white text-[#b85d34]"
                      }`}
                    >
                      H-{item.daysToExpiry} · {status}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold text-[#6b625a]">
                        {CATEGORY_LABELS[item.category]}
                      </p>
                      <h3 className="font-bold text-[#1c1815] text-sm mt-0.5 leading-snug">
                        {item.productName}
                      </h3>
                      <p className="text-xs text-[#6b625a] mt-1.5">
                        Kedaluwarsa: {item.daysToExpiry === 0 ? "Hari ini" : `${item.daysToExpiry} hari lagi`}
                      </p>
                      <p className="text-xs text-[#6b625a]">
                        Sisa stok: <strong className="text-[#1c1815]">{item.stockLeft} {item.unit}</strong>
                      </p>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-[#e8e0d3] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.stockLeft <= 3 ? "bg-[#b3261e]" : item.stockLeft <= 8 ? "bg-[#dfb15b]" : "bg-[#241e1a]"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.round((item.stockLeft / Math.max(1, item.initialQty)) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#ece5d9] space-y-2.5">
                      <div>
                        <p className="text-xl font-extrabold text-[#b85d34] tabular-nums leading-none">
                          {formatRupiah(item.finalPrice)}
                        </p>
                        {item.discountPct > 0 && (
                          <p className="text-xs text-[#6b625a] line-through tabular-nums mt-1">
                            {formatRupiah(item.originalPrice)}
                          </p>
                        )}
                      </div>

                      {inCart > 0 ? (
                        <div className="flex items-center justify-between border border-[#b85d34] rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => setCartQty(item, inCart - 1)}
                            className="min-w-[36px] min-h-[36px] rounded bg-[#f6e7dc] text-[#b85d34] flex items-center justify-center cursor-pointer"
                            aria-label="Kurangi"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="font-bold text-sm tabular-nums">{inCart}</span>
                          <button
                            type="button"
                            onClick={() => setCartQty(item, inCart + 1)}
                            className="min-w-[36px] min-h-[36px] rounded bg-[#241e1a] text-white flex items-center justify-center cursor-pointer"
                            aria-label="Tambah"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={session?.state !== "LIVE"}
                          onClick={() => setCartQty(item, 1)}
                          className="pos-btn-outline w-full text-xs cursor-pointer disabled:opacity-50"
                        >
                          {session?.state === "LIVE" ? "Tambah ke Keranjang" : "Sesi Belum Dibuka"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </>
        )}
        </div>

        <aside className="hidden lg:block w-[340px] shrink-0 sticky top-20 pos-card p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#e4dccf]">
            <h2 className="text-base font-extrabold text-[#1c1815]">Keranjang Belanja</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#f6e7dc] text-[#b85d34] text-xs font-bold">
              {totalCount} item
            </span>
          </div>

          {cartLines.length === 0 ? (
            <p className="text-xs text-[#6b625a] text-center py-8 bg-[#f4efe6] rounded-lg border border-dashed border-[#e4dccf]">
              Keranjang masih kosong. Pilih produk promo di samping.
            </p>
          ) : (
            <form onSubmit={handleCheckout} className="space-y-3">
              <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
                {cartLines.map(({ product, qty }) => (
                  <div key={product.id} className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ece5d9]">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1c1815] truncate">{product.productName}</p>
                      <p className="text-[11px] text-[#b85d34] font-semibold">
                        {formatRupiah(product.finalPrice)} x {qty}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCartQty(product, qty - 1)}
                        className="w-7 h-7 rounded border border-[#e4dccf] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setCartQty(product, qty + 1)}
                        className="w-7 h-7 rounded bg-[#241e1a] text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-xs font-bold text-[#b85d34]">
                <span>Total Hemat</span>
                <span>{formatRupiah(totalSaved)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-[#1c1815]">
                <span>Bayar di Kasir</span>
                <span>{formatRupiah(totalPay)}</span>
              </div>
              <div>
                <label htmlFor="buyerNameSide" className="block text-xs font-bold text-[#6b625a] mb-1">
                  Nama Pembeli
                </label>
                <input
                  id="buyerNameSide"
                  required
                  minLength={2}
                  value={buyerName}
                  onChange={(event) => setBuyerName(event.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="pos-input w-full px-3 text-sm"
                />
              </div>
              {error && (
                <p className="text-xs font-semibold text-[#b3261e] bg-[#fce8e6] rounded-lg p-2.5">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={checkingOut}
                className="pos-btn-primary w-full text-sm cursor-pointer disabled:opacity-60"
              >
                {checkingOut ? "Memproses..." : "Checkout & Buat Struk"}
              </button>
            </form>
          )}
        </aside>
      </main>

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Tutup keranjang"
            className="fixed inset-0 bg-[#1c1815]/40"
            onClick={() => setCartOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full p-5 flex flex-col border-l border-[#e4dccf]">
            <div className="flex items-center justify-between pb-3 border-b border-[#e4dccf]">
              <h2 className="text-lg font-extrabold text-[#1c1815]">Keranjang ({totalCount})</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[#f4efe6]"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {cartLines.length === 0 ? (
                <p className="text-sm text-[#6b625a] text-center py-8">Keranjang masih kosong.</p>
              ) : (
                cartLines.map(({ product, qty }) => (
                  <div key={product.id} className="pos-card p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#1c1815]">{product.productName}</p>
                      <p className="text-xs text-[#b85d34] font-semibold">
                        {formatRupiah(product.finalPrice)} x {qty}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCartQty(product, qty - 1)}
                        className="w-9 h-9 rounded-lg border border-[#e4dccf] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setCartQty(product, qty + 1)}
                        className="w-9 h-9 rounded-lg bg-[#241e1a] text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cartLines.length > 0 && (
              <form onSubmit={handleCheckout} className="pt-4 border-t border-[#e4dccf] space-y-3">
                <div className="flex justify-between text-xs font-bold text-[#b85d34]">
                  <span>Total Hemat</span>
                  <span>{formatRupiah(totalSaved)}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#1c1815]">
                  <span>Bayar di Kasir</span>
                  <span>{formatRupiah(totalPay)}</span>
                </div>
                <div>
                  <label htmlFor="buyerName" className="block text-xs font-bold text-[#6b625a] mb-1">
                    Nama Pembeli
                  </label>
                  <input
                    id="buyerName"
                    required
                    minLength={2}
                    value={buyerName}
                    onChange={(event) => setBuyerName(event.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="pos-input w-full px-3 text-sm"
                  />
                </div>
                {error && (
                  <p className="text-xs font-semibold text-[#b3261e] bg-[#fce8e6] rounded-lg p-2.5">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={checkingOut}
                  className="pos-btn-primary w-full text-sm cursor-pointer disabled:opacity-60"
                >
                  {checkingOut ? "Memproses..." : "Checkout & Buat Struk"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
