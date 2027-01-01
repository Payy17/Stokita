import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, KeyRound, ShoppingBasket, Store } from "lucide-react";
import type { Category } from "@prisma/client";
import { HeroSessionCard } from "@/components/HeroSessionCard";
import { IntroSplitLoader } from "@/components/IntroSplitLoader";
import { ClipReveal, ScrollReveal } from "@/components/MotionPrimitives";
import { ProductVisual } from "@/components/RetailArt";
import { StokitaLogo } from "@/components/StokitaLogo";
import { CATEGORY_LABELS } from "@/lib/format";
import { prisma } from "@/lib/db";
import { formatWibTime, isFullDayDailyWindow, normalizeActiveSessionWindow, wibDateKey } from "@/lib/wib";

export const dynamic = "force-dynamic";

type Featured = {
  id: string;
  name: string;
  category: Category;
  unit: string;
  originalPrice: number;
  finalPrice: number;
  discountPct: number;
  stockLeft: number;
};

const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

async function loadLanding(): Promise<{
  activeSkuCount: number;
  totalUnits: number;
  topDiscount: number;
  eyebrowLabel: string;
  session: { releaseAt: string; endsAt: string } | null;
  featured: Featured[];
}> {
  try {
    const now = new Date();
    const todayKey = wibDateKey(now);
    const draft =
      (await prisma.promoDraft.findFirst({
        where: { status: "APPROVED", promoDate: todayKey },
        orderBy: { decidedAt: "desc" },
        include: {
          items: {
            where: { selected: true, stockLeft: { gt: 0 } },
            include: { batch: { include: { product: true } } },
            orderBy: { discountPct: "desc" },
          },
        },
      })) ||
      (await prisma.promoDraft.findFirst({
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        include: {
          items: {
            where: { selected: true, stockLeft: { gt: 0 } },
            include: { batch: { include: { product: true } } },
            orderBy: { discountPct: "desc" },
          },
        },
      }));

    if (!draft) {
      return {
        activeSkuCount: 0,
        totalUnits: 0,
        topDiscount: 0,
        eyebrowLabel: "SESI WIB",
        session: null,
        featured: [],
      };
    }

    const picked: typeof draft.items = [];
    const seenCategories = new Set<Category>();
    for (const item of draft.items) {
      if (picked.length < 4 && !seenCategories.has(item.batch.product.category)) {
        seenCategories.add(item.batch.product.category);
        picked.push(item);
      }
    }
    for (const item of draft.items) {
      if (picked.length >= 4) break;
      if (!picked.some((p) => p.id === item.id)) picked.push(item);
    }

    const rawWindow = { releaseAt: draft.releaseAt, endsAt: draft.endsAt };
    const normalized = normalizeActiveSessionWindow(rawWindow, now);
    const eyebrowLabel = isFullDayDailyWindow(rawWindow)
      ? "SESI WIB"
      : formatWibTime(normalized.releaseAt);

    return {
      activeSkuCount: draft.items.length,
      totalUnits: draft.items.reduce((sum, item) => sum + item.stockLeft, 0),
      topDiscount: draft.items.reduce((max, item) => Math.max(max, item.discountPct), 0),
      eyebrowLabel,
      session: {
        releaseAt: normalized.releaseAt.toISOString(),
        endsAt: normalized.endsAt.toISOString(),
      },
      featured: picked.map((item) => ({
        id: item.id,
        name: item.batch.product.name,
        category: item.batch.product.category,
        unit: item.batch.product.unit,
        originalPrice: item.originalPrice,
        finalPrice: item.finalPrice,
        discountPct: item.discountPct,
        stockLeft: item.stockLeft,
      })),
    };
  } catch {
    return {
      activeSkuCount: 0,
      totalUnits: 0,
      topDiscount: 0,
      eyebrowLabel: "SESI WIB",
      session: null,
      featured: [],
    };
  }
}

const STEPS = [
  {
    icon: ShoppingBasket,
    title: "Pilih produk hemat",
    body: "Stok ritel yang masih layak pakai, dengan harga yang benar-benar dipangkas.",
  },
  {
    icon: KeyRound,
    title: "Klaim tanpa login",
    body: "Isi nama, tekan klaim, dan kode ambil unik langsung muncul dalam hitungan detik.",
  },
  {
    icon: Store,
    title: "Ambil & bayar di kasir",
    body: "Tunjukkan kode di kasir. Barangmu sudah disisihkan, tinggal bayar dan bawa pulang.",
  },
];

export default async function HomePage() {
  const { activeSkuCount, totalUnits, topDiscount, eyebrowLabel, session, featured } = await loadLanding();

  return (
    <IntroSplitLoader>
      <main className="min-h-screen bg-[#f6f3ec] text-[#191815] overflow-x-hidden">
        <div className="border-b border-black/[0.07] bg-[#f6f3ec]">
          <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-18 flex items-center justify-between gap-4">
            <Link href="/" aria-label="Beranda Stokita" className="inline-flex items-center min-h-11">
              <StokitaLogo size="md" />
            </Link>
            <nav className="flex items-center gap-2 sm:gap-5">
              <Link
                href="/store"
                className="hidden sm:inline-flex items-center min-h-11 px-2 text-sm font-semibold text-[#191815] hover:text-[#066839] transition-colors"
              >
                Etalase Promo
              </Link>
              <Link
                href="/login"
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#152a20] hover:bg-[#066839] text-white text-sm font-bold inline-flex items-center justify-center transition-colors"
              >
                Masuk Gudang
              </Link>
            </nav>
          </header>
        </div>

        <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
                <span className="w-6 h-px bg-[#066839]" aria-hidden="true" />
                Katalog Hemat Harian · {eyebrowLabel}
              </div>
              <ClipReveal>
                <h1 className="font-bold text-[#191815] tracking-tight leading-[1.03] text-[clamp(2.25rem,4.7vw,3.9rem)]">
                  Belanja harian, harga yang lebih ramah.
                </h1>
              </ClipReveal>
              <p className="text-base text-[#4b4842] max-w-md leading-relaxed">
                Kebutuhan rumah, makanan kemasan, dan minuman pilihan dengan potongan nyata. Klaim online, ambil di toko.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-4">
                <Link
                  href="/store"
                  className="group min-h-[46px] px-7 rounded-full bg-[#152a20] hover:bg-[#066839] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
                >
                  Lihat Promo
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <span className="text-xs font-semibold text-[#4b4842]">
                  Tanpa akun · Bayar langsung di kasir
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-[28px] overflow-hidden border border-black/[0.08] dark-stage-grid p-4 sm:p-6 shadow-[0_24px_60px_-28px_rgba(21,42,32,0.45)]">
                <div className="relative h-28 sm:h-32 rounded-2xl overflow-hidden border border-white/12 mb-4 bg-[#1c3629]">
                  <Image
                    src="/images/hero-retail-warm.jpg"
                    alt="Rak toko ritel Stokita berisi produk kemasan kebutuhan harian dan minuman"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    className="object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/45 to-transparent"
                  />
                  <p className="absolute left-3.5 bottom-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white/95">
                    Rak Ritel · Stok Terkurasi Hari Ini
                  </p>
                </div>

                <HeroSessionCard activeSkuCount={activeSkuCount} totalUnits={totalUnits} session={session} />
              </div>
            </div>
          </div>
        </section>

        {featured.length > 0 && (
          <section className="border-t border-black/[0.08] bg-[#f6f3ec]">
            <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#4b4842]">
                  Pratinjau Promo Aktif Hari Ini
                </p>
                <Link
                  href="/store"
                  className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-bold text-[#152a20] underline underline-offset-4 decoration-black/25 hover:text-[#066839] hover:decoration-[#066839] transition-colors"
                >
                  Lihat semua ({activeSkuCount})
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {featured.map((item) => (
                  <li key={item.id} className="h-full">
                    <Link
                      href={`/store?sku=${encodeURIComponent(item.id)}`}
                      className="lift group h-full bg-white rounded-2xl border border-black/[0.07] overflow-hidden flex flex-col hover:border-[#066839]/50 transition-colors"
                    >
                      <div className="relative h-28 sm:h-32 bg-[#efeae0] overflow-hidden border-b border-black/[0.05]">
                        <ProductVisual name={item.name} category={item.category} compact />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#b84a24] text-white text-xs font-extrabold tabular-nums">
                          -{item.discountPct}%
                        </span>
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/95 border border-black/[0.06] text-[11px] font-bold text-[#191815] tabular-nums">
                          Sisa {item.stockLeft}
                        </span>
                      </div>
                      <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#5e5a52]">
                            {CATEGORY_LABELS[item.category]}
                          </p>
                          <h3 className="text-sm font-bold text-[#191815] leading-snug line-clamp-2 mt-1 group-hover:text-[#066839] transition-colors">
                            {item.name}
                          </h3>
                        </div>
                        <div className="flex items-baseline gap-2 tabular-nums">
                          <span className="text-base font-extrabold text-[#152a20]">
                            {rupiah(item.finalPrice)}
                          </span>
                          <span className="text-xs text-[#5e5a52] opacity-60 line-through">
                            {rupiah(item.originalPrice)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section className="bg-[#fcfbf9] border-y border-black/[0.07]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
            <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-black/[0.07]">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#b84a24]">Cara belanja</p>
                <h2 className="mt-2.5 font-bold text-[#191815] tracking-[-0.03em] leading-[1.02] text-[clamp(1.9rem,4.6vw,3rem)]">
                  Tiga langkah, tanpa antre panjang.
                </h2>
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4b4842]">
                01 &mdash; 03 · Alur O2O
              </p>
            </ScrollReveal>

            <ol className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-black/[0.07]">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="py-7 md:py-8 md:px-6 first:md:pl-0 last:md:pr-0"
                >
                  <ScrollReveal delay={index * 0.09}>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-4xl font-semibold text-[#191815]/20 tabular-nums">
                        0{index + 1}
                      </span>
                      <span className="w-10 h-10 rounded-full border border-black/[0.08] bg-[#f6f3ec] flex items-center justify-center">
                        <step.icon className="w-5 h-5 text-[#152a20]" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-6 text-xl font-bold text-[#191815]">{step.title}</h3>
                    <p className="mt-2 text-sm sm:text-base text-[#4b4842] leading-relaxed">{step.body}</p>
                  </ScrollReveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-8 border-b border-black/[0.07]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#066839]">Etalase Kurasi</p>
              <h2 className="mt-2 font-bold text-[#191815] tracking-[-0.035em] leading-[1.02] text-[clamp(2rem,5.2vw,3.5rem)]">
                Temukan hemat harianmu.
              </h2>
            </div>
            <Link
              href="/store"
              className="min-h-[46px] px-6 rounded-full bg-[#152a20] hover:bg-[#066839] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              Buka Etalase
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </ScrollReveal>

          {featured.length > 0 ? (
            <ul className="mt-10 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {featured.map((item, index) => (
                <li key={item.id} className="h-full">
                  <ScrollReveal delay={index * 0.08} className="lift h-full bg-white rounded-2xl border border-black/[0.07] shadow-sm overflow-hidden flex flex-col">
                    <div className="relative aspect-[4/3] bg-[#efeae0] overflow-hidden border-b border-black/[0.05]">
                      <ProductVisual name={item.name} category={item.category} />
                      <span className="absolute top-3 left-3 rounded-full bg-[#b84a24] text-white text-xs font-extrabold px-2.5 py-1 tabular-nums">
                        -{item.discountPct}%
                      </span>
                    </div>
                    <div className="p-4 flex flex-col flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5e5a52]">
                        {CATEGORY_LABELS[item.category]}
                      </p>
                      <h3 className="mt-1.5 font-bold text-[#191815] leading-snug line-clamp-2">{item.name}</h3>
                      <div className="mt-auto pt-4 flex items-end justify-between gap-2">
                        <div>
                          <p className="text-xs text-[#5e5a52] opacity-60 line-through tabular-nums">{rupiah(item.originalPrice)}</p>
                          <p className="text-xl font-extrabold text-[#152a20] tabular-nums">{rupiah(item.finalPrice)}</p>
                        </div>
                        <p className="text-xs text-[#5e5a52] tabular-nums">Sisa {item.stockLeft} {item.unit}</p>
                      </div>
                      <Link
                        href={`/store?sku=${encodeURIComponent(item.id)}`}
                        className="mt-4 pos-btn-outline inline-flex items-center justify-center text-sm"
                      >
                        Klaim
                      </Link>
                    </div>
                  </ScrollReveal>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-12 text-center text-[#4b4842]">
              Belum ada promo yang tayang hari ini. Daftar promo dibuka setiap hari untuk etalase ritel.
            </p>
          )}
        </section>

        <section className="relative overflow-hidden bg-[#152a20] text-[#fcfbf9] border-t border-black/[0.12]">
          <div className="relative w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20 grid md:grid-cols-2 gap-8 items-end">
            <ScrollReveal>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#f3b699]">
                Sorotan sesi hari ini
              </p>
              <h2 className="mt-3 font-bold tracking-[-0.03em] leading-[1.02] text-[clamp(2rem,5vw,3.5rem)]">
                {topDiscount > 0 ? `Hemat sampai ${topDiscount}% hari ini.` : "Promo baru setiap hari."}
              </h2>
            </ScrollReveal>
            <ScrollReveal delay={0.1} className="md:justify-self-end space-y-5">
              <p className="text-white/75 max-w-sm leading-relaxed">
                {activeSkuCount > 0
                  ? `${activeSkuCount} produk ritel dengan total ${totalUnits} unit siap diklaim. Stok terbatas, siapa cepat dia dapat.`
                  : "Etalase diperbarui setiap hari dengan produk pilihan dari rak toko."}
              </p>
              <Link
                href="/store"
                className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-full bg-[#fcfbf9] text-[#152a20] text-sm font-extrabold hover:bg-[#fdece4] hover:text-[#b84a24] transition-colors"
              >
                Lihat Promo
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </ScrollReveal>
          </div>
        </section>

        <footer className="border-t border-black/[0.07] bg-[#f6f3ec]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-7 flex flex-col sm:flex-row gap-3 justify-between text-sm text-[#4b4842]">
            <p>Stokita Retail · Waktu Indonesia Barat</p>
            <Link href="/login" className="hover:text-[#152a20] font-semibold transition-colors">
              Area staf
            </Link>
          </div>
        </footer>
      </main>
    </IntroSplitLoader>
  );
}
