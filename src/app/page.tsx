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
  previewItems: Featured[];
  curatedItems: Featured[];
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
        eyebrowLabel: "SESI 16:00 WIB",
        session: null,
        previewItems: [],
        curatedItems: [],
      };
    }

    const ordered: typeof draft.items = [];
    const seenCategories = new Set<Category>();
    for (const item of draft.items) {
      if (ordered.length < 4 && !seenCategories.has(item.batch.product.category)) {
        seenCategories.add(item.batch.product.category);
        ordered.push(item);
      }
    }
    for (const item of draft.items) {
      if (!ordered.some((p) => p.id === item.id)) ordered.push(item);
    }

    const mapItem = (item: (typeof draft.items)[number]): Featured => ({
      id: item.id,
      name: item.batch.product.name,
      category: item.batch.product.category,
      unit: item.batch.product.unit,
      originalPrice: item.originalPrice,
      finalPrice: item.finalPrice,
      discountPct: item.discountPct,
      stockLeft: item.stockLeft,
    });

    const previewItems = ordered.slice(0, 4).map(mapItem);
    const remaining = ordered.slice(4, 8).map(mapItem);
    const curatedItems = remaining.length > 0 ? remaining : previewItems;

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
      previewItems,
      curatedItems,
    };
  } catch {
    return {
      activeSkuCount: 0,
      totalUnits: 0,
      topDiscount: 0,
      eyebrowLabel: "SESI WIB",
      session: null,
      previewItems: [],
      curatedItems: [],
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
  const { activeSkuCount, totalUnits, topDiscount, eyebrowLabel, session, previewItems, curatedItems } =
    await loadLanding();

  return (
    <IntroSplitLoader>
      <main className="paper-grain sunlit-grid min-h-screen text-[#1c1b18] overflow-x-hidden">
        <div className="relative z-20 border-b border-black/[0.06] bg-[#f5f0e8]/90 backdrop-blur-sm">
          <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
            <Link href="/" aria-label="Beranda Stokita" className="inline-flex items-center min-h-11">
              <StokitaLogo size="md" />
            </Link>
            <nav className="flex items-center gap-2 sm:gap-5">
              <Link
                href="/store"
                className="hidden sm:inline-flex items-center min-h-11 px-2 text-sm font-semibold text-[#1c1b18] hover:text-[#066839] transition-colors"
              >
                Etalase Promo
              </Link>
              <Link
                href="/login"
                className="min-h-[44px] px-5 py-2 rounded-full bg-[#162c22] hover:bg-[#066839] text-white text-sm font-bold inline-flex items-center justify-center transition-colors"
              >
                Masuk Gudang
              </Link>
            </nav>
          </header>
        </div>

        <section className="relative overflow-hidden border-b border-black/[0.06]">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 right-0 w-[58%] bg-[#ebe3d6] hero-photo-fade pointer-events-none"
          >
            <Image
              src="/images/hero-retail-warm.jpg"
              alt="Rak kayu toko ritel modern bernuansa hangat berisi produk kemasan harian dan minuman"
              fill
              priority
              sizes="58vw"
              className="object-cover object-center"
            />
            <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#f5f0e8] via-[#f5f0e8]/95 to-transparent" />
          </div>

          <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-5 pb-6 lg:pt-7 lg:pb-7">
            <div className="relative grid lg:grid-cols-12 gap-6 lg:gap-8 items-end">
              <p
                aria-hidden="true"
                className="pointer-events-none select-none hidden sm:block absolute left-0 bottom-0 font-display font-bold leading-none tracking-[-0.06em] text-[clamp(4.2rem,9.5vw,8.5rem)] text-[#1c1b18]/[0.04]"
              >
                HEMAT
              </p>

              <div className="relative z-10 lg:col-span-7 space-y-4 lg:pb-3">
                <div className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
                  <span className="w-6 h-px bg-[#066839]" aria-hidden="true" />
                  Katalog Hemat Harian · {eyebrowLabel}
                </div>
                <ClipReveal>
                  <h1 className="font-bold text-[#1c1b18] tracking-tight leading-[1.02] text-[clamp(2.25rem,5vw,4rem)] max-w-xl">
                    Belanja harian, harga yang lebih ramah.
                  </h1>
                </ClipReveal>
                <p className="text-sm sm:text-base text-[#5c584f] max-w-md leading-relaxed">
                  Kebutuhan rumah, makanan kemasan, dan minuman pilihan dengan potongan nyata. Klaim online, ambil di toko.
                </p>
                <div className="pt-0.5 flex flex-wrap items-center gap-4">
                  <Link
                    href="/store"
                    className="group min-h-[46px] px-7 rounded-full bg-[#162c22] hover:bg-[#066839] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98]"
                  >
                    Lihat Promo
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                  <span className="text-xs font-semibold text-[#5c584f]">
                    Tanpa akun · Bayar langsung di kasir
                  </span>
                </div>
              </div>

              <div className="relative z-10 lg:col-span-5 space-y-3.5">
                <div className="lg:hidden relative h-32 rounded-2xl overflow-hidden bg-[#ebe3d6] border border-black/[0.06]">
                  <Image
                    src="/images/hero-retail-warm.jpg"
                    alt="Rak toko ritel modern Stokita"
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover object-center"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#f5f0e8]/95 to-transparent" />
                </div>
                <HeroSessionCard activeSkuCount={activeSkuCount} totalUnits={totalUnits} session={session} />
              </div>
            </div>

            {previewItems.length > 0 && (
              <div className="relative z-20 mt-5 lg:mt-6 pt-4 border-t border-black/[0.07]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#5c584f]">
                    Pratinjau Promo Aktif Hari Ini
                  </p>
                  <Link
                    href="/store"
                    className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-3.5 py-1 rounded-full bg-[#f5f0e8]/95 border border-black/10 text-xs font-bold text-[#162c22] hover:border-[#066839] hover:text-[#066839] transition-colors shadow-xs"
                  >
                    Lihat semua ({activeSkuCount})
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {previewItems.map((item) => (
                    <li key={item.id} className="h-full">
                      <Link
                        href={`/store?sku=${encodeURIComponent(item.id)}`}
                        className="lift group h-full flex items-center gap-3 p-2.5 sm:p-3 rounded-2xl border border-black/[0.07] bg-white shadow-sm hover:border-[#066839]/45 transition-colors"
                      >
                        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#f7f3ec] border border-black/[0.06]">
                          <ProductVisual name={item.name} category={item.category} compact />
                        </div>
                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-0.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-[#fdece4] text-[#b84a24] text-[11px] font-extrabold tabular-nums">
                              -{item.discountPct}%
                            </span>
                            <span className="text-[11px] font-medium text-[#6d685e] tabular-nums">
                              Sisa {item.stockLeft}
                            </span>
                          </div>
                          <p className="text-[13px] font-bold text-[#1c1b18] leading-snug line-clamp-2 group-hover:text-[#066839] transition-colors">
                            {item.name}
                          </p>
                          <p className="text-sm font-extrabold text-[#162c22] tabular-nums">
                            {rupiah(item.finalPrice)}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        <section className="bg-[#fcfbf9] border-b border-black/[0.06]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
            <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-black/[0.07]">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#b84a24]">Cara belanja</p>
                <h2 className="mt-2.5 font-bold text-[#1c1b18] tracking-[-0.03em] leading-[1.02] text-[clamp(1.9rem,4.6vw,3rem)]">
                  Tiga langkah, tanpa antre panjang.
                </h2>
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5c584f]">
                01 &mdash; 03 · Langkah Cepat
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
                      <span className="font-display text-4xl font-semibold text-[#1c1b18]/20 tabular-nums">
                        0{index + 1}
                      </span>
                      <span className="w-10 h-10 rounded-full border border-black/[0.08] bg-[#f5f0e8] flex items-center justify-center">
                        <step.icon className="w-5 h-5 text-[#162c22]" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-6 text-xl font-bold text-[#1c1b18]">{step.title}</h3>
                    <p className="mt-2 text-sm sm:text-base text-[#5c584f] leading-relaxed">{step.body}</p>
                  </ScrollReveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-22">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-8 border-b border-black/[0.07]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#066839]">Etalase Kurasi</p>
              <h2 className="mt-2 font-bold text-[#1c1b18] tracking-[-0.035em] leading-[1.02] text-[clamp(2rem,5.2vw,3.5rem)]">
                Temukan hemat harianmu.
              </h2>
            </div>
            <Link
              href="/store"
              className="min-h-[46px] px-6 rounded-full bg-[#162c22] hover:bg-[#066839] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              Buka Etalase
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </ScrollReveal>

          {curatedItems.length > 0 ? (
            <ul className="mt-10 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {curatedItems.map((item, index) => (
                <li key={item.id} className="h-full">
                  <ScrollReveal delay={index * 0.08} className="lift h-full bg-white rounded-2xl border border-black/[0.07] shadow-sm overflow-hidden flex flex-col">
                    <div className="relative aspect-[16/10] bg-[#f7f3ec] overflow-hidden border-b border-black/[0.05]">
                      <ProductVisual name={item.name} category={item.category} />
                      <span className="absolute top-3 left-3 rounded-full bg-[#fdece4] text-[#b84a24] text-xs font-extrabold px-2.5 py-1 tabular-nums">
                        -{item.discountPct}%
                      </span>
                    </div>
                    <div className="p-4 flex flex-col flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6d685e]">
                        {CATEGORY_LABELS[item.category]}
                      </p>
                      <h3 className="mt-1.5 font-bold text-[#1c1b18] leading-snug line-clamp-2 min-h-[2.75rem]">
                        {item.name}
                      </h3>
                      <div className="mt-auto pt-4 space-y-4">
                        <div className="flex items-end justify-between gap-2">
                          <div>
                            <p className="text-xs text-[#6d685e] opacity-60 line-through tabular-nums">
                              {rupiah(item.originalPrice)}
                            </p>
                            <p className="text-xl font-extrabold text-[#162c22] tabular-nums">
                              {rupiah(item.finalPrice)}
                            </p>
                          </div>
                          <p className="text-xs text-[#6d685e] tabular-nums">
                            Sisa {item.stockLeft} {item.unit}
                          </p>
                        </div>
                        <Link
                          href={`/store?sku=${encodeURIComponent(item.id)}`}
                          className="pos-btn-outline w-full inline-flex items-center justify-center text-sm"
                        >
                          Klaim
                        </Link>
                      </div>
                    </div>
                  </ScrollReveal>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-12 text-center text-[#5c584f]">
              Belum ada promo yang tayang hari ini. Daftar promo dibuka setiap hari untuk etalase ritel.
            </p>
          )}
        </section>

        <section className="relative overflow-hidden bg-[#162c22] text-[#fcfbf9] border-t border-black/[0.12]">
          <div className="relative w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-22 grid md:grid-cols-2 gap-8 items-end">
            <ScrollReveal>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#f3b699]">
                Sorotan sesi hari ini
              </p>
              <h2 className="mt-3 font-bold tracking-[-0.03em] leading-[1.02] text-[clamp(2rem,5vw,3.5rem)]">
                {topDiscount > 0 ? `Hemat sampai ${topDiscount}% hari ini.` : "Promo baru setiap hari."}
              </h2>
            </ScrollReveal>
            <ScrollReveal delay={0.1} className="md:justify-self-end space-y-5">
              <p className="text-white/80 max-w-sm leading-relaxed">
                {activeSkuCount > 0
                  ? `${activeSkuCount} produk ritel dengan total ${totalUnits} unit siap diklaim. Stok terbatas, siapa cepat dia dapat.`
                  : "Etalase diperbarui setiap hari dengan produk pilihan dari rak toko."}
              </p>
              <Link
                href="/store"
                className="inline-flex items-center gap-2 min-h-[46px] px-6 rounded-full bg-[#fcfbf9] text-[#162c22] text-sm font-extrabold hover:bg-[#fdece4] hover:text-[#b84a24] transition-colors"
              >
                Lihat Promo
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </ScrollReveal>
          </div>
        </section>

        <footer className="border-t border-black/[0.06] bg-[#f5f0e8]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-7 flex flex-col sm:flex-row gap-3 justify-between text-sm text-[#5c584f]">
            <p>Stokita Retail · Waktu Indonesia Barat</p>
            <Link href="/login" className="hover:text-[#162c22] font-semibold transition-colors">
              Area staf
            </Link>
          </div>
        </footer>
      </main>
    </IntroSplitLoader>
  );
}
