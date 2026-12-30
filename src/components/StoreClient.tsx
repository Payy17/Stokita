"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Cookie,
  Home,
  MapPin,
  Milk,
  Minus,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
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

interface ReceiptData {
  claimCode: string;
  buyerName: string;
  total: number;
  totalSaved: number;
  pickupDeadline: string;
  items: Array<{ name: string; qty: number; unitPrice: number }>;
}

const PROMO_BANNER_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=85";

const CATEGORY_MEDIA: Record<
  Category,
  {
    image: string;
    bg: string;
    iconBg: string;
    iconColor: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  MINUMAN_SUSU: {
    image: "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80",
    bg: "from-[#ecfdf5] to-[#a7f3d0]",
    iconBg: "bg-[#ecfdf5]",
    iconColor: "text-[#064e3b]",
    Icon: Milk,
  },
  MAKANAN_SNACK: {
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
    bg: "from-[#fef3c7] to-[#fed7aa]",
    iconBg: "bg-[#fef3c7]",
    iconColor: "text-[#92400e]",
    Icon: Cookie,
  },
  SEMBAKO_DAPUR: {
    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
    bg: "from-[#fef9c3] to-[#d1fae5]",
    iconBg: "bg-[#fef9c3]",
    iconColor: "text-[#065f46]",
    Icon: ShoppingBasket,
  },
  PERAWATAN_RUMAH: {
    image: "https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=800&q=80",
    bg: "from-[#ffedd5] to-[#fecdd3]",
    iconBg: "bg-[#ffedd5]",
    iconColor: "text-[#9a3412]",
    Icon: Sparkles,
  },
};

const ORDER_STEPS = ["Diajukan", "Diproses", "Siap Diambil", "Selesai"];

type StoreView = "promo" | "orders";

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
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
  const [cart, setCart] = useState<Record<string, number>>({});
  const [buyerName, setBuyerName] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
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
        setError(payload.error || "Checkout gagal. Periksa kembali sisa stok.");
        await fetchLatest();
        return;
      }

      setReceipt(payload.order);
      setCart({});
      setCartOpen(false);
      setActiveView("orders");
      setBuyerName("");
      await fetchLatest();
    } finally {
      setCheckingOut(false);
    }
  }

  const countdownTarget =
    session?.state === "UPCOMING" ? session.releaseAt : session?.state === "LIVE" ? session.endsAt : null;

  return (
    <div className="min-h-screen bg-[#f9fafb] pb-24 lg:pb-12">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <StokitaLogo size="sm" />
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-[#374151] border-l border-emerald-100 pl-2">
              <Store className="w-3 h-3 shrink-0 text-[#059669]" />
              16:00 WIB
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView(activeView === "orders" ? "promo" : "orders")}
              className="hidden sm:inline-flex clay-btn-soft px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer"
            >
              {activeView === "orders" ? "Lihat Promo" : "Pesanan"}
            </button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full clay-btn-deep text-xs font-bold cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{totalCount}</span>
            </motion.button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-6">
        {activeView === "orders" ? (
          <section className="space-y-5">
            <h1 className="text-2xl font-extrabold text-[#064e3b]">Lacak Status Klaim</h1>

            {receipt ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="clay-card rounded-3xl overflow-hidden"
              >
                <div className="clay-hero text-white p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-emerald-100">Kode Klaim / Kupon</p>
                    <p className="text-3xl sm:text-4xl font-extrabold font-mono tracking-widest mt-1">
                      {receipt.claimCode}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-emerald-100">Pembeli</p>
                    <p className="text-lg font-extrabold">{receipt.buyerName}</p>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-4 gap-2">
                    {ORDER_STEPS.map((step, idx) => {
                      const active = idx <= 2;
                      return (
                        <div key={step} className="text-center space-y-2">
                          <div className="relative flex items-center justify-center">
                            {idx > 0 && (
                              <span
                                className={`absolute right-1/2 left-[-50%] h-0.5 top-1/2 -translate-y-1/2 ${
                                  idx <= 2 ? "bg-[#10b981]" : "bg-gray-200"
                                }`}
                              />
                            )}
                            <span
                              className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                active ? "bg-[#059669] text-white" : "bg-gray-200 text-gray-500"
                              }`}
                            >
                              {idx < 2 ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                            </span>
                          </div>
                          <p className={`text-[11px] font-bold ${active ? "text-[#064e3b]" : "text-[#6b7280]"}`}>
                            {step}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2 text-sm border-t border-gray-100 pt-4">
                    {receipt.items.map((line) => (
                      <div key={line.name} className="flex justify-between text-[#374151]">
                        <span>{line.name} x {line.qty}</span>
                        <span className="font-bold text-[#064e3b] tabular-nums">
                          {formatRupiah(line.unitPrice * line.qty)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex flex-wrap justify-between gap-2 text-sm">
                    <span className="clay-pill-butter px-3 py-1 rounded-full font-bold text-xs">
                      Hemat {formatRupiah(receipt.totalSaved)}
                    </span>
                    <span className="font-extrabold text-[#064e3b]">
                      Bayar di Kasir: {formatRupiah(receipt.total)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b7280]">
                    Batas ambil: {formatWibDateTime(new Date(receipt.pickupDeadline))}. Tunjukkan kode di atas kepada kasir.
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="clay-card rounded-3xl p-10 text-center space-y-3">
                <p className="font-bold text-[#064e3b]">Belum ada pesanan pada sesi ini</p>
                <p className="text-xs text-[#6b7280]">
                  Pilih produk promo di etalase untuk mendapatkan kode klaim digital.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveView("promo")}
                  className="clay-btn-primary px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer"
                >
                  Jelajahi Promo
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            <section className="relative rounded-3xl overflow-hidden min-h-[190px] sm:min-h-[220px] flex items-end bg-[#064e3b] shadow-md">
              <img
                src={PROMO_BANNER_IMAGE}
                alt="Promo harian Stokita Retail"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#042f24]/90 via-[#064e3b]/65 to-transparent"
              />
              <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full clay-pill-peach text-[11px] font-extrabold">
                    <Tag className="w-3 h-3" />
                    Flash Sale Harian · 16:00 WIB
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                    {!session
                      ? "Menunggu Sesi Promo"
                      : session.state === "UPCOMING"
                        ? "Segera Dibuka Hari Ini"
                        : session.state === "LIVE"
                          ? "Hemat Hingga 70%"
                          : "Sesi Hari Ini Selesai"}
                  </h1>
                  {session && (
                    <p className="text-xs text-emerald-100">
                      Waktu ambil {formatWibTime(new Date(session.releaseAt))} – {formatWibTime(new Date(session.endsAt))}
                    </p>
                  )}
                </div>

                {countdownTarget && (
                  <div className="bg-white/15 backdrop-blur border border-white/25 rounded-2xl px-4 py-2.5 text-center self-start sm:self-auto text-white">
                    <p className="text-[10px] text-emerald-100 uppercase tracking-wider font-bold">
                      {session?.state === "UPCOMING" ? "Buka dalam" : "Tutup dalam"}
                    </p>
                    <p className="text-2xl font-extrabold font-mono tracking-wider tabular-nums">
                      {formatCountdown(countdownTarget, nowMs)}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <div className="relative">
              <Search className="w-4 h-4 text-[#059669] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Cari susu, roti, sembako, atau produk harian..."
                className="clay-input w-full pl-11 pr-4 py-3 rounded-2xl text-sm text-[#064e3b] focus:outline-none"
              />
            </div>

            <div className="flex gap-4 overflow-x-auto pb-2">
              {CATEGORY_OPTIONS.map((option) => {
                const active = category === option.value;
                const VisualIcon =
                  option.value === "ALL" ? ShoppingBag : CATEGORY_MEDIA[option.value].Icon;
                const circleBg =
                  option.value === "ALL" ? "bg-[#ecfdf5]" : CATEGORY_MEDIA[option.value].iconBg;
                const circleColor =
                  option.value === "ALL" ? "text-[#059669]" : CATEGORY_MEDIA[option.value].iconColor;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setCategory(option.value)}
                    className="shrink-0 flex flex-col items-center gap-2 w-[74px] cursor-pointer"
                  >
                    <div
                      className={`relative w-14 h-14 rounded-full flex items-center justify-center transition-transform active:scale-95 ${
                        active ? "clay-btn-primary text-white" : `${circleBg} ${circleColor} clay-card`
                      }`}
                    >
                      <VisualIcon className="w-6 h-6" />
                    </div>
                    <span
                      className={`text-[11px] leading-tight text-center ${
                        active ? "font-extrabold text-[#064e3b]" : "font-semibold text-[#374151]"
                      }`}
                    >
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {filteredItems.length === 0 ? (
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="clay-card rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center gap-4"
              >
                <FloatingArt amplitude={7} duration={3.8}>
                  <RetailBasket3D className="w-40 h-40 sm:w-48 sm:h-48" />
                </FloatingArt>
                <div className="max-w-md space-y-2">
                  <span className="inline-block clay-pill-butter px-3.5 py-1 rounded-full text-xs font-bold">
                    Belum Ada Sesi Promo Aktif
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#064e3b]">
                    Toko sedang menyiapkan promo produk hemat berikutnya
                  </h2>
                  <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                    Sesi flash sale dibuka pukul 16:00 WIB setelah draf promo disetujui pemilik toko.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchLatest}
                  className="clay-btn-primary px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer active:scale-95 transition-transform"
                >
                  Segarkan Etalase
                </button>
              </motion.section>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredItems.map((item, idx) => {
                  const soldOut = item.stockLeft <= 0;
                  const media = CATEGORY_MEDIA[item.category];
                  const inCart = cart[item.id] || 0;

                  return (
                    <motion.article
                      key={item.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: Math.min(idx * 0.04, 0.25) }}
                      whileHover={{ y: -4 }}
                      onClick={() => setDetailItem(item)}
                      className={`clay-card rounded-3xl overflow-hidden flex flex-col cursor-pointer ${
                        soldOut ? "opacity-75" : ""
                      }`}
                    >
                      <div className={`relative h-44 bg-gradient-to-br ${media.bg} overflow-hidden`}>
                        <img
                          src={media.image}
                          alt={item.productName}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold ${
                            soldOut
                              ? "bg-gray-200 text-gray-700"
                              : item.stockLeft <= 5
                                ? "clay-pill-peach"
                                : "clay-pill-butter"
                          }`}
                        >
                          {soldOut ? "Habis" : `Sisa ${item.stockLeft}`}
                        </span>
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full clay-pill-peach text-xs font-extrabold">
                          -{item.discountPct}%
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold text-[#059669]">
                            {CATEGORY_LABELS[item.category]} · H-{item.daysToExpiry}
                          </p>
                          <h3 className="font-extrabold text-[#064e3b] text-base leading-snug mt-0.5">
                            {item.productName}
                          </h3>
                        </div>

                        <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[11px] text-[#6b7280] line-through tabular-nums">
                              {formatRupiah(item.originalPrice)}
                            </p>
                            <p className="text-lg font-extrabold text-[#059669] tabular-nums">
                              {formatRupiah(item.finalPrice)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              if (!soldOut && session?.state === "LIVE") {
                                setCartQty(item, inCart + 1);
                              }
                            }}
                            disabled={soldOut || session?.state !== "LIVE"}
                            className="px-4 py-2 rounded-full clay-btn-primary text-xs font-bold disabled:opacity-40 cursor-pointer active:scale-95"
                          >
                            {soldOut ? "Habis" : inCart > 0 ? `+1 (${inCart})` : "Klaim"}
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      <AnimatePresence>
        {detailItem && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-label="Tutup detail"
              className="fixed inset-0 bg-[#064e3b]/40 backdrop-blur-[2px]"
              onClick={() => setDetailItem(null)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="relative h-56 bg-[#ecfdf5]">
                <img
                  src={CATEGORY_MEDIA[detailItem.category].image}
                  alt={detailItem.productName}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-[#064e3b] flex items-center justify-center shadow cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <span className="absolute bottom-3 left-4 clay-pill-peach px-3 py-1 rounded-full text-xs font-extrabold">
                  Diskon -{detailItem.discountPct}%
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <p className="text-xs font-bold text-[#059669]">{CATEGORY_LABELS[detailItem.category]}</p>
                  <h2 className="text-xl font-extrabold text-[#064e3b] mt-0.5">{detailItem.productName}</h2>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-2xl bg-[#f9fafb] border border-gray-100 p-3">
                    <p className="text-[10px] font-bold text-[#6b7280] uppercase">Sisa Stok</p>
                    <p className="text-sm font-extrabold text-[#064e3b] mt-0.5">
                      {detailItem.stockLeft} {detailItem.unit}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#fef3c7]/60 p-3">
                    <p className="text-[10px] font-bold text-[#92400e] uppercase">Kedaluwarsa</p>
                    <p className="text-sm font-extrabold text-[#92400e] mt-0.5">H-{detailItem.daysToExpiry}</p>
                  </div>
                  <div className="rounded-2xl bg-[#ecfdf5] p-3">
                    <p className="text-[10px] font-bold text-[#065f46] uppercase">Ambil</p>
                    <p className="text-xs font-extrabold text-[#064e3b] mt-1 flex items-center justify-center gap-0.5">
                      <MapPin className="w-3 h-3" /> Toko
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#6b7280] line-through">{formatRupiah(detailItem.originalPrice)}</p>
                    <p className="text-2xl font-extrabold text-[#059669]">{formatRupiah(detailItem.finalPrice)}</p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    disabled={detailItem.stockLeft <= 0 || session?.state !== "LIVE"}
                    onClick={() => {
                      setCartQty(detailItem, (cart[detailItem.id] || 0) + 1);
                      setDetailItem(null);
                      setCartOpen(true);
                    }}
                    className="px-6 py-3.5 rounded-full clay-btn-primary text-sm font-bold disabled:opacity-45 cursor-pointer"
                  >
                    {detailItem.stockLeft <= 0 ? "Stok Habis" : "Klaim Sekarang"}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {cartOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-label="Tutup keranjang"
              className="fixed inset-0 bg-[#064e3b]/35 backdrop-blur-[2px]"
              onClick={() => setCartOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="relative z-10 w-full max-w-md bg-[#fffdf8] h-full p-5 flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
                <h2 className="text-lg font-extrabold text-[#064e3b]">Keranjang Klaim ({totalCount})</h2>
                <button type="button" onClick={() => setCartOpen(false)} className="p-1.5 rounded-xl hover:bg-[#ecfdf5]">
                  <X className="w-5 h-5 text-[#064e3b]" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-3">
                {cartLines.length === 0 ? (
                  <p className="text-sm text-[#374151] text-center py-8">Keranjang masih kosong.</p>
                ) : (
                  cartLines.map(({ product, qty }) => (
                    <div key={product.id} className="clay-card rounded-2xl p-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#064e3b]">{product.productName}</p>
                        <p className="text-xs text-[#059669] font-semibold">{formatRupiah(product.finalPrice)}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCartQty(product, qty - 1)}
                          className="w-7 h-7 rounded-full bg-[#ecfdf5] text-[#064e3b] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => setCartQty(product, qty + 1)}
                          className="w-7 h-7 rounded-full clay-btn-deep flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cartLines.length > 0 && (
                <form onSubmit={handleCheckout} className="pt-4 border-t border-emerald-100 space-y-3">
                  <div className="flex justify-between text-xs font-bold text-[#059669]">
                    <span>Total Hemat</span>
                    <span>{formatRupiah(totalSaved)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#064e3b]">
                    <span>Bayar di Kasir</span>
                    <span>{formatRupiah(totalPay)}</span>
                  </div>
                  <div>
                    <label htmlFor="buyerName" className="block text-xs font-bold text-[#374151] mb-1">
                      Nama Pembeli
                    </label>
                    <input
                      id="buyerName"
                      required
                      minLength={2}
                      value={buyerName}
                      onChange={(event) => setBuyerName(event.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="clay-input w-full px-3.5 py-2.5 rounded-2xl text-sm focus:outline-none"
                    />
                  </div>
                  {error && (
                    <p className="text-xs text-[#9a3412] bg-[#ffedd5] rounded-2xl p-2.5 font-semibold">
                      {error}
                    </p>
                  )}
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={checkingOut}
                    className="w-full py-3.5 rounded-full clay-btn-primary font-bold text-sm disabled:opacity-60 cursor-pointer"
                  >
                    {checkingOut ? "Memproses..." : "Klaim & Buat Kode"}
                  </motion.button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-gray-100 grid grid-cols-4 h-16">
        <Link href="/" className="flex flex-col items-center justify-center text-[11px] text-[#6b7280] gap-0.5">
          <Home className="w-5 h-5" />
          Beranda
        </Link>
        <button
          type="button"
          onClick={() => setActiveView("promo")}
          className={`flex flex-col items-center justify-center text-[11px] gap-0.5 cursor-pointer ${
            activeView === "promo" ? "font-bold text-[#059669]" : "text-[#6b7280]"
          }`}
        >
          <Clock className="w-5 h-5" />
          Promo
        </button>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex flex-col items-center justify-center text-[11px] text-[#6b7280] gap-0.5 cursor-pointer"
        >
          <ShoppingCart className="w-5 h-5" />
          Klaim ({totalCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveView("orders")}
          className={`flex flex-col items-center justify-center text-[11px] gap-0.5 cursor-pointer ${
            activeView === "orders" ? "font-bold text-[#059669]" : "text-[#6b7280]"
          }`}
        >
          <ReceiptText className="w-5 h-5" />
          Pesanan
        </button>
      </nav>
    </div>
  );
}
