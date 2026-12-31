"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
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
import { formatWibDateTime, NO_EXPIRY_DAYS, resolveSessionDisplay } from "@/lib/wib";
import { ProductVisual } from "@/components/RetailArt";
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

const CATEGORY_ICON: Record<"ALL" | Category, React.ComponentType<{ className?: string }>> = {
  ALL: LayoutGrid,
  KEBUTUHAN_HARIAN: ShoppingBag,
  MAKANAN_KEMASAN: Package,
  MINUMAN_DAIRY: Milk,
  PERAWATAN_RUMAH: Home,
};

type SortKey = "urgent" | "discount" | "cheapest";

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
  const pinDialogRef = useRef<HTMLDialogElement>(null);
  const [highlightedSku, setHighlightedSku] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  async function copyClaimCode(codeToCopy: string) {
    try {
      await navigator.clipboard.writeText(codeToCopy);
      setCopiedCode(codeToCopy);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {}
  }

  useEffect(() => {
    const sku = new URLSearchParams(window.location.search).get("sku");
    if (!sku) return;
    setHighlightedSku(sku);
    const el = document.getElementById(`sku-${sku}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);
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
      pinDialogRef.current?.showModal();
      await syncHistory(payload.order.claimCode);
      await fetchLatest();
    } finally {
      setCheckingOut(false);
    }
  }

  const sessionDisplay = resolveSessionDisplay(session, nowMs);

  return (
    <div className="paper-grain sunlit-grid min-h-screen text-[#1c1b18]">
      <header className="sticky top-0 z-30 bg-[#f5f0e8]/90 backdrop-blur-sm border-b border-black/[0.06]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center">
            <StokitaLogo size="md" />
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView("catalog")}
              className={`hidden sm:inline-flex px-4 min-h-[44px] rounded-full text-xs font-bold items-center cursor-pointer ${
                activeView === "catalog" ? "bg-[#162e22] text-[#fcfbf9]" : "pos-btn-outline"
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
                activeView === "history" ? "bg-[#162e22] text-[#fcfbf9]" : "pos-btn-outline"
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
                activeView === "maps" ? "bg-[#162e22] text-[#fcfbf9]" : "pos-btn-outline"
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lokasi Toko</span>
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

      <main className="max-w-7xl mx-auto px-4 pt-6 pb-28 lg:pb-10 flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full space-y-5">
        {activeView === "maps" ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-[#11221a]">Lokasi Pengambilan Toko</h1>
                <p className="text-xs sm:text-sm text-[#55665e] mt-0.5">{STORE_ADDRESS}</p>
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
              <div className="w-full h-[380px] sm:h-[420px] bg-[#e6f2ec]">
                <iframe
                  title="Peta Lokasi Toko Stokita"
                  src={OSM_EMBED_URL}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
              <div className="p-4 grid sm:grid-cols-2 gap-3 text-xs border-t border-[#dce3de]">
                <p className="text-[#55665e]">
                  <strong className="text-[#11221a] block">Jam Pengambilan</strong>
                  Flash Sale harian pukul 16:00 – 21:00 WIB
                </p>
                <p className="text-[#55665e]">
                  <strong className="text-[#11221a] block">Cara Pengambilan</strong>
                  Tunjukkan claimCode (STK-...) di kasir utama.
                </p>
              </div>
            </div>
          </section>
        ) : activeView === "history" ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-extrabold text-[#11221a]">Riwayat Pembelian</h1>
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
              <div className="pos-card border-2 border-[#066839] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce3de] pb-3">
                  <div>
                    <p className="text-xs font-bold text-[#066839]">Detail Struk Digital</p>
                    <p className="text-base font-extrabold text-[#11221a]">{receipt.buyerName}</p>
                  </div>
                  <div className="text-left sm:text-right space-y-1.5">
                    <p className="text-[11px] text-[#55665e] font-semibold">Kode Ambil Kasir</p>
                    <div className="flex items-center sm:justify-end gap-2">
                      <p className="text-2xl sm:text-3xl font-extrabold font-mono text-[#066839]">{receipt.claimCode}</p>
                      <button
                        type="button"
                        onClick={() => copyClaimCode(receipt.claimCode)}
                        className="pos-btn-outline px-3 min-h-[38px] inline-flex items-center gap-1.5 text-xs cursor-pointer"
                      >
                        {copiedCode === receipt.claimCode ? <Check className="w-3.5 h-3.5 text-[#066839]" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedCode === receipt.claimCode ? "Tersalin" : "Salin"}
                      </button>
                    </div>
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
                <div className="pt-3 border-t border-[#dce3de] flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-bold text-[#066839]">Hemat: {formatRupiah(receipt.totalSaved)}</span>
                  <span className="font-extrabold text-[#11221a]">Total: {formatRupiah(receipt.total)}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#55665e]">
                    Batas ambil: {formatWibDateTime(new Date(receipt.pickupDeadline))}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveView("maps")}
                    className="pos-btn-outline px-3.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#066839]" />
                    Lokasi Ambil
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {history.length === 0 ? (
                <div className="pos-card p-8 text-center text-sm text-[#55665e]">
                  Belum ada riwayat pembelian di perangkat ini.
                </div>
              ) : (
                history.map((order) => (
                  <button
                    key={order.claimCode}
                    type="button"
                    onClick={() => setReceipt(order)}
                    className="w-full text-left pos-card p-4 flex items-center justify-between gap-3 hover:border-[#066839] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-extrabold text-[#066839]">{order.claimCode}</p>
                      <p className="text-xs text-[#55665e] truncate">
                        {order.buyerName} · {order.items.length} item · {formatRupiah(order.total)}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded text-xs font-bold shrink-0 ${
                        order.status === "PICKED_UP"
                          ? "bg-[#e6f2ec] text-[#066839]"
                          : "bg-[#f8ecd6] text-[#11221a]"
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
        <section className="pos-card-teal p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#dfb15b] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {sessionDisplay.badge}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1.5">
              {sessionDisplay.headline}
            </h1>
            <p className="text-xs text-[#fcfbf9]/80 mt-1">
              Pengambilan: {sessionDisplay.windowText}
            </p>
          </div>
          <div className="bg-[#0a1a13] border border-[#fcfbf9]/15 rounded-xl px-4 py-3 text-center self-start sm:self-auto min-w-[160px]">
            <p className="text-[10px] text-[#fcfbf9]/75 uppercase tracking-wider font-semibold">
              {sessionDisplay.countdownLabel}
            </p>
            <p className="text-2xl font-extrabold font-mono tracking-wider tabular-nums mt-0.5" suppressHydrationWarning>
              {sessionDisplay.countdownText}
            </p>
          </div>
        </section>

        {receipt && (
          <section className="pos-card border-2 border-[#066839] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce3de] pb-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-[#066839]" />
                <div>
                  <p className="text-xs font-bold text-[#066839]">Struk Belanja Digital</p>
                  <p className="text-base font-extrabold text-[#11221a]">{receipt.buyerName}</p>
                </div>
              </div>
              <div className="text-left sm:text-right space-y-1.5">
                <p className="text-[11px] text-[#55665e] font-semibold">Kode Ambil Kasir</p>
                <div className="flex items-center sm:justify-end gap-2">
                  <p className="text-3xl font-extrabold font-mono tracking-widest text-[#066839]">
                    {receipt.claimCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyClaimCode(receipt.claimCode)}
                    className="pos-btn-outline px-3 min-h-[38px] inline-flex items-center gap-1.5 text-xs cursor-pointer"
                  >
                    {copiedCode === receipt.claimCode ? <Check className="w-3.5 h-3.5 text-[#066839]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode === receipt.claimCode ? "Tersalin" : "Salin"}
                  </button>
                </div>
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
            <div className="pt-3 border-t border-[#dce3de] flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-bold text-[#066839]">Hemat: {formatRupiah(receipt.totalSaved)}</span>
              <span className="font-extrabold text-[#11221a]">Total Bayar: {formatRupiah(receipt.total)}</span>
            </div>
            <p className="text-xs text-[#55665e]">
              Batas pengambilan: {formatWibDateTime(new Date(receipt.pickupDeadline))}.
            </p>
          </section>
        )}

        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-[#55665e] absolute left-3.5 top-1/2 -translate-y-1/2" />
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
                      ? "bg-[#162e22] border-[#162e22] text-[#fcfbf9]"
                      : "bg-[#fcfbf9] border-[rgb(28_24_21/0.09)] text-[#11221a] hover:border-[#066839]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="whitespace-nowrap">{option.label}</span>
                  <span className={`tabular-nums ${active ? "text-[#dfb15b]" : "text-[#55665e]"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {filteredItems.length === 0 ? (
          <section className="pos-card p-10 text-center space-y-3">
            <h2 className="text-lg font-extrabold text-[#11221a]">
              Belum ada produk promo yang tersedia
            </h2>
            <p className="text-sm text-[#55665e]">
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
              const isNoExpiry = item.daysToExpiry >= NO_EXPIRY_DAYS;
              const isHighlighted = highlightedSku === item.id;

              return (
                <article
                  id={`sku-${item.id}`}
                  key={item.id}
                  className={`pos-card lift overflow-hidden flex flex-col transition-all ${
                    isHighlighted ? "ring-2 ring-[#066839] ring-offset-2 ring-offset-[#f5f3ee]" : ""
                  }`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ProductVisual name={item.productName} category={item.category} />
                    {item.discountPct > 0 && (
                      <span
                        className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-xs font-extrabold tabular-nums ${
                          item.discountPct >= 40
                            ? "bg-[#fdece4] text-[#b84a24]"
                            : "bg-[#162c22] text-white"
                        }`}
                      >
                        -{item.discountPct}%
                      </span>
                    )}
                    <span
                      className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                        isNoExpiry
                          ? "bg-[#fcfbf9]/95 text-[#11221a]"
                          : item.daysToExpiry <= 4
                            ? "bg-[#fce8e6] text-[#b3261e]"
                            : item.daysToExpiry <= 14
                              ? "bg-[#f8ecd6] text-[#11221a]"
                              : "bg-[#fcfbf9]/95 text-[#066839]"
                      }`}
                    >
                      {isNoExpiry
                        ? item.discountPct >= 35
                          ? "Cuci rak"
                          : "Stok berlebih"
                        : item.daysToExpiry === 0
                          ? "Exp hari ini"
                          : `Exp ${item.daysToExpiry} hari`}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#55665e]">
                        {CATEGORY_LABELS[item.category]}
                      </p>
                      <h3 className="font-bold text-[#11221a] text-sm mt-1 leading-snug">
                        {item.productName}
                      </h3>
                      <p className="text-xs text-[#55665e] mt-1.5">
                        {isNoExpiry
                          ? "Cuci rak · Stok berlebih"
                          : `Simpan: ${item.daysToExpiry === 0 ? "Hari ini" : `${item.daysToExpiry} hari lagi`}`}
                      </p>
                      <p className="text-xs text-[#55665e]">
                        Sisa stok: <strong className="text-[#11221a]">{item.stockLeft} {item.unit}</strong>
                      </p>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-[#e2e8e4] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.stockLeft <= 3 ? "bg-[#b3261e]" : item.stockLeft <= 8 ? "bg-[#dfb15b]" : "bg-[#162e22]"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.round((item.stockLeft / Math.max(1, item.initialQty)) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[rgb(17_34_26/0.08)] space-y-2.5">
                      <div>
                        <p className="text-2xl font-extrabold text-[#11221a] tabular-nums leading-none">
                          {formatRupiah(item.finalPrice)}
                        </p>
                        {item.discountPct > 0 && (
                          <p className="text-xs text-[#55665e] opacity-55 line-through tabular-nums mt-1">
                            {formatRupiah(item.originalPrice)}
                          </p>
                        )}
                      </div>

                      {inCart > 0 ? (
                        <div className="flex items-center justify-between border border-[#066839] rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => setCartQty(item, inCart - 1)}
                            className="min-w-[36px] min-h-[36px] rounded bg-[#e6f2ec] text-[#066839] flex items-center justify-center cursor-pointer"
                            aria-label="Kurangi"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="font-bold text-sm tabular-nums">{inCart}</span>
                          <button
                            type="button"
                            onClick={() => setCartQty(item, inCart + 1)}
                            className="min-w-[36px] min-h-[36px] rounded bg-[#162e22] text-white flex items-center justify-center cursor-pointer"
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
          <div className="flex items-center justify-between pb-3 border-b border-[#dce3de]">
            <h2 className="text-base font-extrabold text-[#11221a]">Keranjang Belanja</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#e6f2ec] text-[#066839] text-xs font-bold">
              {totalCount} item
            </span>
          </div>

          {cartLines.length === 0 ? (
            <p className="text-xs text-[#55665e] text-center py-8 bg-[#f5f3ee] rounded-lg border border-dashed border-[#dce3de]">
              Keranjang masih kosong. Pilih produk promo di samping.
            </p>
          ) : (
            <form onSubmit={handleCheckout} className="space-y-3">
              <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
                {cartLines.map(({ product, qty }) => (
                  <div key={product.id} className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e8ede9]">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#11221a] truncate">{product.productName}</p>
                      <p className="text-[11px] text-[#066839] font-semibold">
                        {formatRupiah(product.finalPrice)} x {qty}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCartQty(product, qty - 1)}
                        className="w-7 h-7 rounded border border-[#dce3de] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setCartQty(product, qty + 1)}
                        className="w-7 h-7 rounded bg-[#162e22] text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-xs font-bold text-[#066839]">
                <span>Total Hemat</span>
                <span>{formatRupiah(totalSaved)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-[#11221a]">
                <span>Bayar di Kasir</span>
                <span>{formatRupiah(totalPay)}</span>
              </div>
              <div>
                <label htmlFor="buyerNameSide" className="block text-xs font-bold text-[#55665e] mb-1">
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
            className="fixed inset-0 bg-[#11221a]/40"
            onClick={() => setCartOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full p-5 flex flex-col border-l border-[#dce3de]">
            <div className="flex items-center justify-between pb-3 border-b border-[#dce3de]">
              <h2 className="text-lg font-extrabold text-[#11221a]">Keranjang ({totalCount})</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[#f5f3ee]"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {cartLines.length === 0 ? (
                <p className="text-sm text-[#55665e] text-center py-8">Keranjang masih kosong.</p>
              ) : (
                cartLines.map(({ product, qty }) => (
                  <div key={product.id} className="pos-card p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#11221a]">{product.productName}</p>
                      <p className="text-xs text-[#066839] font-semibold">
                        {formatRupiah(product.finalPrice)} x {qty}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCartQty(product, qty - 1)}
                        className="w-9 h-9 rounded-lg border border-[#dce3de] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setCartQty(product, qty + 1)}
                        className="w-9 h-9 rounded-lg bg-[#162e22] text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cartLines.length > 0 && (
              <form onSubmit={handleCheckout} className="pt-4 border-t border-[#dce3de] space-y-3">
                <div className="flex justify-between text-xs font-bold text-[#066839]">
                  <span>Total Hemat</span>
                  <span>{formatRupiah(totalSaved)}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#11221a]">
                  <span>Bayar di Kasir</span>
                  <span>{formatRupiah(totalPay)}</span>
                </div>
                <div>
                  <label htmlFor="buyerName" className="block text-xs font-bold text-[#55665e] mb-1">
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

      {totalCount > 0 && activeView === "catalog" && !cartOpen && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#fcfbf9] border-t border-[rgb(17_34_26/0.12)] px-4 py-3 shadow-[0_-12px_30px_-18px_rgb(17_34_26/0.35)]">
          <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#55665e] tabular-nums">
                {totalCount} item · Hemat {formatRupiah(totalSaved)}
              </p>
              <p className="text-lg font-extrabold text-[#11221a] tabular-nums leading-tight">
                {formatRupiah(totalPay)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="pos-btn-primary px-6 text-sm shrink-0 cursor-pointer"
            >
              Klaim
            </button>
          </div>
        </div>
      )}

      <dialog
        ref={pinDialogRef}
        className="m-auto w-[min(92vw,460px)] rounded-[20px] bg-[#fcfbf9] text-[#11221a] border border-[rgb(17_34_26/0.12)] p-0 shadow-2xl"
      >
        {receipt && (
          <div className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-[#066839] shrink-0" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
                    Klaim Berhasil
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#11221a]">
                    PIN Pengambilan Kasir
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => pinDialogRef.current?.close()}
                aria-label="Tutup modal PIN"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 rounded-full hover:bg-[#f0f3f0] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-[#11221a] text-[#fcfbf9] text-center space-y-2">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#dfb15b] font-bold">
                Tunjukkan di Kasir · {receipt.buyerName}
              </p>
              <p className="text-3xl sm:text-4xl font-extrabold font-mono tracking-widest tabular-nums">
                {receipt.claimCode}
              </p>
              <p className="text-xs text-[#fcfbf9]/75 tabular-nums">
                Batas ambil: {formatWibDateTime(new Date(receipt.pickupDeadline))}
              </p>
            </div>

            <div className="flex justify-between text-sm pt-1 border-t border-[rgb(17_34_26/0.08)] tabular-nums">
              <span className="font-bold text-[#066839]">Hemat {formatRupiah(receipt.totalSaved)}</span>
              <span className="font-extrabold text-[#11221a]">Bayar {formatRupiah(receipt.total)}</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => copyClaimCode(receipt.claimCode)}
                className="pos-btn-primary flex-1 px-4 inline-flex items-center justify-center gap-2 text-sm cursor-pointer"
              >
                {copiedCode === receipt.claimCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedCode === receipt.claimCode ? "PIN Tersalin" : "Salin PIN"}
              </button>
              <button
                type="button"
                onClick={() => {
                  pinDialogRef.current?.close();
                  setActiveView("history");
                }}
                className="pos-btn-outline flex-1 px-4 text-sm cursor-pointer"
              >
                Lihat Struk
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
