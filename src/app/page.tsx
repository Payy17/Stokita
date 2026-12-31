import Link from "next/link";
import { ArrowRight, ArrowUpRight, KeyRound, ShoppingBasket, Store } from "lucide-react";
import type { Category } from "@prisma/client";
import { HeroSessionCard } from "@/components/HeroSessionCard";
import { IntroSplitLoader } from "@/components/IntroSplitLoader";
import { ClipReveal, ParallaxWord, ScrollReveal } from "@/components/MotionPrimitives";
import { ProductVisual, RescueBag3D } from "@/components/RetailArt";
import { StokitaLogo } from "@/components/StokitaLogo";
import { CATEGORY_LABELS } from "@/lib/format";
import { prisma } from "@/lib/db";
import { wibDateKey } from "@/lib/wib";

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
  session: { releaseAt: string; endsAt: string } | null;
  featured: Featured[];
}> {
  try {
    const todayKey = wibDateKey();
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
      return { activeSkuCount: 0, totalUnits: 0, topDiscount: 0, session: null, featured: [] };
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

    return {
      activeSkuCount: draft.items.length,
      totalUnits: draft.items.reduce((sum, item) => sum + item.stockLeft, 0),
      topDiscount: draft.items.reduce((max, item) => Math.max(max, item.discountPct), 0),
      session: {
        releaseAt: draft.releaseAt.toISOString(),
        endsAt: draft.endsAt.toISOString(),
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
    return { activeSkuCount: 0, totalUnits: 0, topDiscount: 0, session: null, featured: [] };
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
  const { activeSkuCount, totalUnits, topDiscount, session, featured } = await loadLanding();

  return (
    <IntroSplitLoader>
      <main className="min-h-screen bg-[#f5f3ee] text-[#11221a] overflow-x-hidden">
        <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between">
          <Link href="/" aria-label="Beranda Stokita" className="inline-flex items-center min-h-11">
            <StokitaLogo size="md" />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-3">
            <Link
              href="/store"
              className="hidden sm:inline-flex items-center min-h-11 px-3 text-sm font-semibold text-[#11221a] hover:text-[#066839] transition-colors"
            >
              Etalase Promo
            </Link>
            <Link href="/login" className="pos-btn-primary inline-flex items-center gap-1.5 px-5 text-sm">
              Masuk Gudang
            </Link>
          </nav>
        </header>

        <section className="relative w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-16 sm:pb-24">
          <ParallaxWord
            word="HEMAT"
            className="absolute left-4 sm:left-8 top-0 font-display font-bold leading-none tracking-[-0.06em] text-[clamp(5.5rem,17vw,14rem)] text-[#11221a]/[0.045]"
          />

          <div className="relative grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#066839]">
                Promo Ritel Harian · WIB
              </p>
              <ClipReveal>
                <h1 className="font-bold tracking-[-0.035em] leading-[0.98] text-[clamp(2.6rem,7.5vw,5.25rem)]">
                  Belanja harian, harga yang lebih ramah.
                </h1>
              </ClipReveal>
              <p className="text-base sm:text-lg text-[#55665e] max-w-md leading-relaxed">
                Kebutuhan rumah, makanan kemasan, dan minuman pilihan dengan potongan nyata. Klaim online, ambil di toko.
              </p>
              <Link
                href="/store"
                className="group pos-btn-primary inline-flex items-center gap-2 pl-7 pr-5 text-sm"
              >
                Lihat Promo
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-md">
                <div className="relative mx-auto w-56 sm:w-64 -mb-10 z-10">
                  <RescueBag3D className="w-full h-auto" />
                </div>
                <div className="relative z-20">
                  <HeroSessionCard activeSkuCount={activeSkuCount} totalUnits={totalUnits} session={session} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#fcfbf9] border-y border-[rgb(17_34_26/0.07)]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
            <ScrollReveal className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#066839]">Cara belanja</p>
              <h2 className="mt-3 font-bold tracking-[-0.03em] leading-[1.02] text-[clamp(2rem,5vw,3.25rem)]">
                Tiga langkah, tanpa antre panjang.
              </h2>
            </ScrollReveal>

            <ol className="mt-12 grid md:grid-cols-3 gap-8 md:gap-6">
              {STEPS.map((step, index) => (
                <li key={step.title} className="border-t border-[#11221a] pt-6">
                  <ScrollReveal delay={index * 0.1}>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-5xl font-semibold text-[#11221a]/25 tabular-nums">
                        0{index + 1}
                      </span>
                      <step.icon className="w-6 h-6 text-[#066839]" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <h3 className="mt-6 text-xl font-bold">{step.title}</h3>
                    <p className="mt-2 text-[#55665e] leading-relaxed">{step.body}</p>
                  </ScrollReveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
          <ScrollReveal className="text-center max-w-2xl mx-auto">
            <h2 className="font-bold tracking-[-0.035em] leading-[1] text-[clamp(2.25rem,6vw,4rem)]">
              Temukan hemat harianmu.
            </h2>
            <Link href="/store" className="mt-7 pos-btn-primary inline-flex items-center gap-2 px-7 text-sm">
              Buka Etalase
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </ScrollReveal>

          {featured.length > 0 ? (
            <ul className="mt-12 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {featured.map((item, index) => (
                <li key={item.id} className="h-full">
                  <ScrollReveal delay={index * 0.08} className="lift h-full bg-[#fcfbf9] rounded-[18px] border border-[rgb(17_34_26/0.09)] overflow-hidden flex flex-col">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <ProductVisual name={item.name} category={item.category} />
                      <span className="absolute top-3 left-3 rounded-md bg-[#066839] text-[#fcfbf9] text-xs font-bold px-2.5 py-1 tabular-nums">
                        -{item.discountPct}%
                      </span>
                    </div>
                    <div className="p-4 flex flex-col flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#55665e]">
                        {CATEGORY_LABELS[item.category]}
                      </p>
                      <h3 className="mt-1.5 font-bold leading-snug line-clamp-2">{item.name}</h3>
                      <div className="mt-auto pt-4 flex items-end justify-between gap-2">
                        <div>
                          <p className="text-xs text-[#76857d] line-through tabular-nums">{rupiah(item.originalPrice)}</p>
                          <p className="text-lg font-bold tabular-nums">{rupiah(item.finalPrice)}</p>
                        </div>
                        <p className="text-xs text-[#55665e] tabular-nums">Sisa {item.stockLeft} {item.unit}</p>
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
            <p className="mt-12 text-center text-[#55665e]">
              Belum ada promo yang tayang hari ini. Daftar promo dibuka setiap hari untuk etalase ritel.
            </p>
          )}
        </section>

        <section className="relative overflow-hidden bg-[#11221a] text-[#fcfbf9]">
          <p
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 whitespace-nowrap text-center font-display font-bold leading-none tracking-[-0.05em] text-[clamp(5rem,18vw,15rem)] text-[#fcfbf9]/[0.05]"
          >
            STOKITA
          </p>
          <div className="relative w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 grid md:grid-cols-2 gap-8 items-end">
            <ScrollReveal>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#dfb15b]">Sorotan sesi hari ini</p>
              <h2 className="mt-3 font-bold tracking-[-0.03em] leading-[1.02] text-[clamp(2rem,5vw,3.5rem)]">
                {topDiscount > 0 ? `Hemat sampai ${topDiscount}% hari ini.` : "Promo baru setiap hari."}
              </h2>
            </ScrollReveal>
            <ScrollReveal delay={0.1} className="md:justify-self-end space-y-5">
              <p className="text-[#fcfbf9]/70 max-w-sm leading-relaxed">
                {activeSkuCount > 0
                  ? `${activeSkuCount} produk ritel dengan total ${totalUnits} unit siap diklaim. Stok terbatas, siapa cepat dia dapat.`
                  : "Etalase diperbarui setiap hari dengan produk pilihan dari rak toko."}
              </p>
              <Link
                href="/store"
                className="inline-flex items-center gap-2 min-h-11 px-6 rounded-full bg-[#fcfbf9] text-[#11221a] text-sm font-bold hover:bg-[#dfb15b] transition-colors"
              >
                Lihat Promo
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </ScrollReveal>
          </div>
        </section>

        <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row gap-3 justify-between text-sm text-[#55665e]">
          <p>Stokita Retail · Waktu Indonesia Barat</p>
          <Link href="/login" className="hover:text-[#11221a] transition-colors">Area staf</Link>
        </footer>
      </main>
    </IntroSplitLoader>
  );
}
