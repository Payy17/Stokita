"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Cookie,
  ExternalLink,
  Home,
  LayoutGrid,
  MapPin,
  Milk,
  Minus,
  Navigation,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { CATEGORY_LABELS, CATEGORY_OPTIONS, formatRupiah } from "@/lib/format";
import { formatWibDateTime, formatWibTime } from "@/lib/wib";
import { RetailBasket3D } from "@/components/RetailArt";
import { FloatingArt } from "@/components/MotionPrimitives";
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

interface OrderRecord {
  claimCode: string;
  buyerName: string;
  status?: "CLAIMED" | "PICKED_UP" | "EXPIRED";
  total: number;
  totalSaved: number;
  pickupDeadline: string;
  createdAt?: string;
  pickedUpAt?: string | null;
  items: Array<{ name: string; qty: number; unitPrice: number }>;
}

const HISTORY_KEY = "stokita_order_codes_v1";
const STORE_LAT = -7.1566;
const STORE_LNG = 112.6555;
const STORE_ADDRESS = "Toko Utama Stokita Retail · Gresik, Jawa Timur";
const STORE_HOURS = "Pengambilan Flash Sale: 16:00 – 21:00 WIB";
const GOOGLE_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${STORE_LAT},${STORE_LNG}`;
const OSM_EMBED_URL = `https://www.openstreetmap.org/export/embed.html?bbox=${STORE_LNG - 0.012},${STORE_LAT - 0.008},${STORE_LNG + 0.012},${STORE_LAT + 0.008}&layer=mapnik&marker=${STORE_LAT},${STORE_LNG}`;

const DEAL_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80";

const CATEGORY_MEDIA: Record<
  Category,
  {
    image: string;
    circleBg: string;
    iconColor: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  MINUMAN_SUSU: {
    image: "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80",
    circleBg: "bg-[#ecf5ee]",
    iconColor: "text-[#1b6a2e]",
    Icon: Milk,
  },
  MAKANAN_SNACK: {
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
    circleBg: "bg-[#fef3c7]",
    iconColor: "text-[#854d0e]",
    Icon: Cookie,
  },
  SEMBAKO_DAPUR: {
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
    circleBg: "bg-[#ffedd5]",
    iconColor: "text-[#9a3412]",
    Icon: ShoppingBasket,
  },
  PERAWATAN_RUMAH: {
    image: "https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=800&q=80",
    circleBg: "bg-[#eff6ff]",
    iconColor: "text-[#1d4ed8]",
    Icon: Sparkles,
  },
};

const ORDER_STEPS = ["Dipesan", "Disiapkan", "Siap Diambil", "Selesai"];

type StoreView = "promo" | "orders" | "maps";

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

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

export function StoreClient({
  initialSession,
  initialItems,
}: {
  initialSession: StoreSession | null;
  initialItems: StoreItem[];
}) {
  const [session, setSession] = useState<StoreSession | null>(initialSession);
  const [items, setItems] = useState<StoreItem[]>(initialItems);
  const [category, setCategory] = useState<"ALL" | Category>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeView, setActiveView] = useState<StoreView>("promo");
  const [detailItem, setDetailItem] = useState<StoreItem | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [buyerName, setBuyerName] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [receipt, setReceipt] = useState<OrderRecord | null>(null);
  const [history, setHistory] = useState<OrderRecord[]>([]);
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
      const payload = (await response.json()) as { orders: OrderRecord[] };
      setHistory(payload.orders);
      if (extraCode) {
        const found = payload.orders.find((o) => o.claimCode === extraCode);
        if (found) setReceipt(found);
      }
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    syncHistory();
  }, [syncHistory]);

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    const poller = setInterval(() => {
      if (document.visibilityState === "visible") fetchLatest();
    }, 10000);
    return () => clearInterval(poller);
  }, [fetchLatest]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchCategory = category === "ALL" || item.category === category;
      const matchQuery = !query || item.productName.toLowerCase().includes(query);
      return matchCategory && matchQuery;
    });
  }, [category, items, searchQuery]);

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

  function openDetail(item: StoreItem) {
    setDetailItem(item);
    setDetailQty(Math.max(1, cart[item.id] || 1));
  }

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
      const payload = (await response.json().catch(() => ({}))) as { orders?: OrderRecord[] };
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
      const payload = (await response.json().catch(() => ({}))) as { error?: string; order?: OrderRecord };
      if (!response.ok || !payload.order) {
        setError(payload.error || "Checkout gagal. Periksa kembali sisa stok.");
        await fetchLatest();
        return;
      }

      setReceipt(payload.order);
      setCart({});
      setCartOpen(false);
      setActiveView("orders");
      setBuyerName("");
      await syncHistory(payload.order.claimCode);
      await fetchLatest();
    } finally {
      setCheckingOut(false);
    }
  }

  const countdownTarget =
    session?.state === "UPCOMING" ? session.releaseAt : session?.state === "LIVE" ? session.endsAt : null;

  function renderCartContent() {
    if (cartLines.length === 0) {
      return (
        <div className="py-10 px-4 text-center rounded-2xl bg-[#f6f9f6] border border-dashed border-[#d7e7da] space-y-2">
          <ShoppingBag className="w-7 h-7 text-[#1b6a2e]/50 mx-auto" />
          <p className="text-xs font-bold text-[#141e16]">Keranjang masih kosong</p>
          <p className="text-[11px] text-[#64746a]">Tekan tombol ADD di produk untuk menambahkan.</p>
        </div>
      );
    }

    return (
      <form onSubmit={handleCheckout} className="space-y-4">
        <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
          {cartLines.map(({ product, qty }) => (
            <div key={product.id} className="flex items-center gap-3 pb-3 border-b border-[#edf1ed]">
              <img
                src={CATEGORY_MEDIA[product.category].image}
                alt={product.productName}
                className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#ecf5ee]"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-[#141e16] truncate">{product.productName}</p>
                <p className="text-xs font-extrabold text-[#1b6a2e] tabular-nums">
                  {formatRupiah(product.finalPrice)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setCartQty(product, qty - 1)}
                  className="w-7 h-7 rounded-full border border-[#d7e7da] flex items-center justify-center text-[#141e16] cursor-pointer"
                  aria-label="Kurangi"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-5 text-center text-xs font-extrabold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setCartQty(product, qty + 1)}
                  className="w-7 h-7 rounded-full bg-[#1b6a2e] text-white flex items-center justify-center cursor-pointer"
                  aria-label="Tambah"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-[#f6f9f6] p-3.5 space-y-1.5 text-xs">
          <div className="flex justify-between text-[#526056]">
            <span>Total Hemat</span>
            <span className="font-bold text-[#1b6a2e] tabular-nums">-{formatRupiah(totalSaved)}</span>
          </div>
          <div className="flex justify-between text-sm font-extrabold text-[#141e16] pt-1.5 border-t border-[#e2eae3]">
            <span>Total Bayar</span>
            <span className="tabular-nums">{formatRupiah(totalPay)}</span>
          </div>
        </div>

        <div>
          <label htmlFor="buyerNameInput" className="block text-xs font-bold text-[#141e16] mb-1">
            Nama Pembeli
          </label>
          <input
            id="buyerNameInput"
            required
            minLength={2}
            value={buyerName}
            onChange={(event) => setBuyerName(event.target.value)}
            placeholder="Masukkan nama Anda"
            className="clay-input w-full px-3.5 py-2.5 rounded-xl text-sm focus:outline-none"
          />
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#9a3412] bg-[#ffedd5] p-2.5 rounded-xl">{error}</p>
        )}

        <button
          type="submit"
          disabled={checkingOut}
          className="w-full py-3 rounded-full clay-btn-primary text-sm font-bold cursor-pointer disabled:opacity-60"
        >
          {checkingOut ? "Memproses..." : "Checkout & Buat Struk"}
        </button>
      </form>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f9f6] pb-28 lg:pb-12">
      <header className="sticky top-0 z-30 bg-white border-b border-[#e6ece7]">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <StokitaLogo size="sm" />
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                setActiveView("maps");
              }}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#526056] border-l border-[#e6ece7] pl-2.5 hover:text-[#1b6a2e] cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1b6a2e]" />
              Gresik · Lokasi Toko
            </button>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView("maps")}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                activeView === "maps" ? "bg-[#1b6a2e] text-white" : "bg-[#ecf5ee] text-[#1b6a2e] hover:bg-[#dcece0]"
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              Maps
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView("orders");
                syncHistory();
              }}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                activeView === "orders" ? "bg-[#1b6a2e] text-white" : "bg-[#ecf5ee] text-[#1b6a2e] hover:bg-[#dcece0]"
              }`}
            >
              <ReceiptText className="w-3.5 h-3.5" />
              Riwayat ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveView("promo")}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                activeView === "promo" ? "bg-[#1b6a2e] text-white" : "bg-[#ecf5ee] text-[#1b6a2e] hover:bg-[#dcece0]"
              }`}
            >
              Katalog
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full clay-btn-primary text-xs font-bold cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{totalCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-5">
        {activeView === "maps" ? (
          <section className="max-w-4xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-[#141e16]">Lokasi Pengambilan Toko</h1>
                <p className="text-xs sm:text-sm text-[#526056] mt-0.5">{STORE_ADDRESS}</p>
              </div>
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="clay-btn-primary px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                Buka di Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="kupa-card rounded-3xl overflow-hidden">
              <div className="w-full h-[380px] sm:h-[440px] bg-[#ecf5ee]">
                <iframe
                  title="Peta Lokasi Stokita Retail"
                  src={OSM_EMBED_URL}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
              <div className="p-5 grid sm:grid-cols-3 gap-4 border-t border-[#e6ece7] bg-white">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#ecf5ee] text-[#1b6a2e] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#141e16]">Alamat Toko</p>
                    <p className="text-xs text-[#526056] mt-0.5">Jl. Veteran No. 12, Gresik, Jawa Timur</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#fef3c7] text-[#854d0e] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#141e16]">Jam Pengambilan</p>
                    <p className="text-xs text-[#526056] mt-0.5">{STORE_HOURS}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#ecf5ee] text-[#1b6a2e] flex items-center justify-center shrink-0">
                    <ReceiptText className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#141e16]">Cara Ambil</p>
                    <p className="text-xs text-[#526056] mt-0.5">Tunjukkan kode klaim (STK-...) di meja kasir.</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : activeView === "orders" ? (
          <section className="max-w-3xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-extrabold text-[#141e16]">Riwayat Pembelian</h1>
              <button
                type="button"
                onClick={() => syncHistory()}
                className="text-xs font-bold text-[#1b6a2e] hover:underline cursor-pointer"
              >
                Segarkan Status
              </button>
            </div>

            <form onSubmit={handleLookup} className="kupa-card rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5">
              <input
                value={lookupCode}
                onChange={(event) => setLookupCode(event.target.value)}
                placeholder="Cari kode klaim, contoh: STK-AB12CD"
                className="clay-input flex-1 px-4 py-2.5 rounded-xl text-sm font-mono uppercase focus:outline-none"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="clay-btn-primary px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {lookupLoading ? "Mencari..." : "Lacak Pesanan"}
              </button>
            </form>

            {lookupError && (
              <p className="text-xs font-semibold text-[#9a3412] bg-[#ffedd5] p-3 rounded-xl">{lookupError}</p>
            )}

            {receipt && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="kupa-card rounded-3xl overflow-hidden"
              >
                <div className="clay-hero text-white p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-white/80">Kode Klaim Kasir</p>
                    <p className="text-3xl sm:text-4xl font-extrabold font-mono tracking-widest mt-1">
                      {receipt.claimCode}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-white/80">Pembeli</p>
                    <p className="text-lg font-extrabold">{receipt.buyerName}</p>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-4 gap-2">
                    {ORDER_STEPS.map((step, idx) => {
                      const doneIdx = receipt.status === "PICKED_UP" ? 3 : 2;
                      const active = idx <= doneIdx;
                      return (
                        <div key={step} className="text-center space-y-1.5">
                          <div className="relative flex items-center justify-center">
                            {idx > 0 && (
                              <span
                                className={`absolute right-1/2 left-[-50%] h-0.5 top-1/2 -translate-y-1/2 ${
                                  idx <= doneIdx ? "bg-[#1b6a2e]" : "bg-[#e2eae3]"
                                }`}
                              />
                            )}
                            <span
                              className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                active ? "bg-[#1b6a2e] text-white" : "bg-[#edf1ed] text-[#64746a]"
                              }`}
                            >
                              {active ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                            </span>
                          </div>
                          <p className={`text-[11px] font-bold ${active ? "text-[#141e16]" : "text-[#64746a]"}`}>
                            {step}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2 text-sm border-t border-[#edf1ed] pt-4">
                    {receipt.items.map((line) => (
                      <div key={line.name} className="flex justify-between text-[#526056]">
                        <span>{line.name} × {line.qty}</span>
                        <span className="font-bold text-[#141e16] tabular-nums">
                          {formatRupiah(line.unitPrice * line.qty)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#edf1ed] flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="px-3 py-1 rounded-full bg-[#fef3c7] text-[#854d0e] font-bold text-xs">
                      Hemat {formatRupiah(receipt.totalSaved)}
                    </span>
                    <span className="font-extrabold text-[#141e16]">
                      Total Bayar: {formatRupiah(receipt.total)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-[#64746a]">
                      Batas ambil: {formatWibDateTime(new Date(receipt.pickupDeadline))}.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveView("maps")}
                      className="px-4 py-2 rounded-full bg-[#ecf5ee] text-[#1b6a2e] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#dcece0]"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Lihat Lokasi Ambil
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            <div className="space-y-3">
              <h2 className="text-sm font-extrabold text-[#141e16]">
                Semua Pesanan di Perangkat Ini ({history.length})
              </h2>
              {history.length === 0 ? (
                <div className="kupa-card rounded-3xl p-10 text-center space-y-3">
                  <p className="font-extrabold text-[#141e16]">Belum ada riwayat pembelian</p>
                  <p className="text-xs text-[#526056]">
                    Pesanan yang kamu buat akan otomatis muncul di sini, atau lacak dengan kode klaim di atas.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveView("promo")}
                    className="clay-btn-primary px-6 py-2.5 rounded-full text-xs font-bold cursor-pointer"
                  >
                    Belanja Sekarang
                  </button>
                </div>
              ) : (
                history.map((order) => {
                  const isPicked = order.status === "PICKED_UP";
                  return (
                    <button
                      key={order.claimCode}
                      type="button"
                      onClick={() => setReceipt(order)}
                      className={`w-full text-left kupa-card rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer hover:border-[#1b6a2e] transition ${
                        receipt?.claimCode === order.claimCode ? "border-[#1b6a2e] bg-[#ecf5ee]/40" : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-sm font-extrabold text-[#1b6a2e]">{order.claimCode}</p>
                        <p className="text-xs font-semibold text-[#141e16] truncate">
                          {order.buyerName} · {order.items.length} item · {formatRupiah(order.total)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold ${
                          isPicked ? "bg-[#ecf5ee] text-[#1b6a2e]" : "bg-[#fef3c7] text-[#854d0e]"
                        }`}
                      >
                        {isPicked ? "Selesai" : "Siap Diambil"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="flex-1 min-w-0 w-full space-y-5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#1b6a2e] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder='Cari "susu", "snack", "sembako"...'
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-[#e6ece7] text-sm text-[#141e16] shadow-xs focus:outline-none focus:border-[#1b6a2e]"
                />
              </div>

              <div className="flex gap-4 overflow-x-auto pb-1">
                {CATEGORY_OPTIONS.map((option) => {
                  const active = category === option.value;
                  const Icon =
                    option.value === "ALL" ? LayoutGrid : CATEGORY_MEDIA[option.value].Icon;
                  const circleBg =
                    option.value === "ALL" ? "bg-[#ecf5ee]" : CATEGORY_MEDIA[option.value].circleBg;
                  const iconColor =
                    option.value === "ALL" ? "text-[#1b6a2e]" : CATEGORY_MEDIA[option.value].iconColor;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setCategory(option.value)}
                      className="shrink-0 flex flex-col items-center gap-2 w-[76px] cursor-pointer"
                    >
                      <span
                        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                          active
                            ? "bg-[#1b6a2e] text-white shadow-md scale-105"
                            : `${circleBg} ${iconColor} border border-white shadow-xs`
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </span>
                      <span
                        className={`text-[11px] leading-tight text-center ${
                          active ? "font-extrabold text-[#1b6a2e]" : "font-semibold text-[#526056]"
                        }`}
                      >
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <section className="clay-hero rounded-3xl p-5 sm:p-6 text-white flex items-center justify-between gap-4 overflow-hidden">
                <div className="space-y-2 min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#f5d042]">
                    Today&apos;s Deal
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                    {!session
                      ? "Menunggu Sesi Promo"
                      : session.state === "UPCOMING"
                        ? "Buka Pukul 16:00 WIB"
                        : session.state === "LIVE"
                          ? "Hemat Hingga 70%"
                          : "Sesi Hari Ini Selesai"}
                  </h1>
                  <p className="text-xs text-white/85">
                    {countdownTarget
                      ? `${session?.state === "UPCOMING" ? "Buka dalam" : "Berakhir dalam"} ${formatCountdown(countdownTarget, nowMs)}`
                      : session
                        ? `Ambil ${formatWibTime(new Date(session.releaseAt))} – ${formatWibTime(new Date(session.endsAt))}`
                        : "Stok pilihan near-expiry tayang setiap sore."}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <img
                    src={DEAL_IMAGE}
                    alt="Promo hari ini"
                    className="hidden sm:block w-28 h-24 rounded-2xl object-cover border-2 border-white/25"
                  />
                  <button
                    type="button"
                    onClick={() => setActiveView("maps")}
                    aria-label="Lihat lokasi toko"
                    className="w-11 h-11 rounded-full bg-[#f5d042] text-[#141e16] flex items-center justify-center shadow-md cursor-pointer hover:brightness-95 transition"
                  >
                    <MapPin className="w-5 h-5" />
                  </button>
                </div>
              </section>

              {filteredItems.length === 0 ? (
                <section className="kupa-card rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center gap-4">
                  <FloatingArt amplitude={7} duration={3.8}>
                    <RetailBasket3D className="w-36 h-36 sm:w-44 sm:h-44" />
                  </FloatingArt>
                  <div className="max-w-md space-y-1.5">
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#141e16]">
                      Belum ada promo yang sesuai
                    </h2>
                    <p className="text-xs sm:text-sm text-[#526056]">
                      Promo akan tampil pukul 16:00 WIB setelah draf disetujui pemilik toko.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchLatest}
                    className="clay-btn-primary px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Segarkan Katalog
                  </button>
                </section>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {filteredItems.map((item, idx) => {
                    const soldOut = item.stockLeft <= 0;
                    const media = CATEGORY_MEDIA[item.category];
                    const inCart = cart[item.id] || 0;

                    return (
                      <motion.article
                        key={item.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                        onClick={() => openDetail(item)}
                        className={`kupa-card rounded-3xl overflow-hidden flex flex-col cursor-pointer transition-transform hover:-translate-y-0.5 ${
                          soldOut ? "opacity-70" : ""
                        }`}
                      >
                        <div className="relative h-32 sm:h-40 bg-[#ecf5ee] overflow-hidden">
                          <img
                            src={media.image}
                            alt={item.productName}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#f5d042] text-[#141e16] text-[11px] font-extrabold">
                            -{item.discountPct}%
                          </span>
                          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/95 text-[#141e16] text-[10px] font-bold">
                            H-{item.daysToExpiry}
                          </span>
                        </div>

                        <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                          <div>
                            <h3 className="font-extrabold text-[#141e16] text-xs sm:text-sm leading-snug line-clamp-2">
                              {item.productName}
                            </h3>
                            <p className="text-[11px] text-[#64746a] mt-0.5">
                              {soldOut ? "Stok habis" : `Sisa ${item.stockLeft} ${item.unit}`}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div>
                              <p className="text-sm sm:text-base font-extrabold text-[#1b6a2e] tabular-nums leading-none">
                                {formatRupiah(item.finalPrice)}
                              </p>
                              <p className="text-[10px] text-[#64746a] line-through tabular-nums mt-0.5">
                                {formatRupiah(item.originalPrice)}
                              </p>
                            </div>

                            {inCart > 0 ? (
                              <div
                                onClick={(event) => event.stopPropagation()}
                                className="flex items-center gap-1 rounded-full bg-[#1b6a2e] text-white p-0.5"
                              >
                                <button
                                  type="button"
                                  onClick={() => setCartQty(item, inCart - 1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                                  aria-label="Kurangi"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-4 text-center text-xs font-extrabold tabular-nums">
                                  {inCart}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setCartQty(item, inCart + 1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                                  aria-label="Tambah"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={soldOut || session?.state !== "LIVE"}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setCartQty(item, 1);
                                }}
                                className="px-3.5 py-1.5 rounded-full border border-[#1b6a2e] bg-white text-[#1b6a2e] text-[11px] font-extrabold cursor-pointer disabled:opacity-35 hover:bg-[#ecf5ee]"
                              >
                                ADD
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </div>

            <aside className="hidden lg:block w-[340px] shrink-0 sticky top-20 kupa-card rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#edf1ed]">
                <h2 className="text-base font-extrabold text-[#141e16]">Keranjang Anda</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#ecf5ee] text-[#1b6a2e] text-xs font-bold">
                  {totalCount} item
                </span>
              </div>
              {renderCartContent()}
            </aside>
          </div>
        )}
      </main>

      {totalCount > 0 && activeView === "promo" && (
        <div className="lg:hidden fixed bottom-[72px] inset-x-4 z-30">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full clay-btn-primary rounded-2xl px-4 py-3 flex items-center justify-between shadow-xl cursor-pointer"
          >
            <div className="text-left">
              <p className="text-xs font-extrabold">{totalCount} item · {formatRupiah(totalPay)}</p>
              <p className="text-[10px] text-white/85">Hemat {formatRupiah(totalSaved)}</p>
            </div>
            <span className="text-xs font-extrabold inline-flex items-center gap-1">
              Lihat Keranjang
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#e6ece7] grid grid-cols-5 h-16 px-1">
        <Link href="/" className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#64746a]">
          <Home className="w-4 h-4" />
          Beranda
        </Link>
        <button
          type="button"
          onClick={() => setActiveView("promo")}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
            activeView === "promo" ? "text-[#1b6a2e]" : "text-[#64746a]"
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          Katalog
        </button>
        <button
          type="button"
          onClick={() => setActiveView("maps")}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
            activeView === "maps" ? "text-[#1b6a2e]" : "text-[#64746a]"
          }`}
        >
          <MapPin className="w-4 h-4" />
          Maps
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveView("orders");
            syncHistory();
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
            activeView === "orders" ? "text-[#1b6a2e]" : "text-[#64746a]"
          }`}
        >
          <ReceiptText className="w-4 h-4" />
          Riwayat
        </button>
        <Link href="/login" className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#64746a]">
          <Store className="w-4 h-4" />
          Gudang
        </Link>
      </nav>

      <AnimatePresence>
        {detailItem && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-label="Tutup detail"
              className="fixed inset-0 bg-[#141e16]/45 backdrop-blur-[2px]"
              onClick={() => setDetailItem(null)}
            />
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="relative h-56 bg-[#ecf5ee]">
                <img
                  src={CATEGORY_MEDIA[detailItem.category].image}
                  alt={detailItem.productName}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white text-[#141e16] shadow flex items-center justify-center cursor-pointer"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <p className="text-xs font-bold text-[#1b6a2e]">
                    {CATEGORY_LABELS[detailItem.category]} · Kedaluwarsa H-{detailItem.daysToExpiry}
                  </p>
                  <h2 className="text-xl font-extrabold text-[#141e16] mt-0.5">
                    {detailItem.productName}
                  </h2>
                  <p className="text-xs text-[#64746a] mt-1">
                    Sisa stok {detailItem.stockLeft} {detailItem.unit} · Hemat -{detailItem.discountPct}%
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#64746a] line-through tabular-nums">
                      {formatRupiah(detailItem.originalPrice)}
                    </p>
                    <p className="text-2xl font-extrabold text-[#1b6a2e] tabular-nums">
                      {formatRupiah(detailItem.finalPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-[#f6f9f6] border border-[#e6ece7] rounded-full p-1">
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 rounded-full bg-white text-[#141e16] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center font-extrabold text-sm tabular-nums">{detailQty}</span>
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => Math.min(detailItem.stockLeft, q + 1))}
                      className="w-8 h-8 rounded-full bg-[#1b6a2e] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={detailItem.stockLeft <= 0 || session?.state !== "LIVE"}
                  onClick={() => {
                    setCartQty(detailItem, detailQty);
                    setDetailItem(null);
                  }}
                  className="w-full py-3.5 rounded-full clay-btn-primary text-sm font-bold cursor-pointer disabled:opacity-45"
                >
                  {detailItem.stockLeft <= 0
                    ? "Stok Habis"
                    : session?.state !== "LIVE"
                      ? "Sesi Belum Dibuka"
                      : `Tambah ke Keranjang · ${formatRupiah(detailItem.finalPrice * detailQty)}`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {cartOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center lg:hidden">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-label="Tutup keranjang"
              className="fixed inset-0 bg-[#141e16]/45"
              onClick={() => setCartOpen(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.24 }}
              className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#edf1ed]">
                <h2 className="text-lg font-extrabold text-[#141e16]">Keranjang ({totalCount})</h2>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="w-9 h-9 rounded-full bg-[#f6f9f6] flex items-center justify-center cursor-pointer"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderCartContent()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
