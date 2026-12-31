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
      <main className="paper-grain min-h-screen bg-[#f4efe6] text-[#11221a] overflow-x-hidden">
        <section className="relative bg-[#0c2d24] text-white overflow-hidden">
          <Image
            src="/images/hero-retail.jpg"
            alt="Rak produk kemasan kebutuhan harian dan minuman toko ritel Stokita"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div aria-hidden="true" className="hero-retail-scrim absolute inset-0" />
          <div aria-hidden="true" className="hero-retail-grain pointer-events-none absolute inset-0" />

          <header className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4 border-b border-white/10">
            <Link href="/" aria-label="Beranda Stokita" className="inline-flex items-center min-h-11">
              <StokitaLogo size="md" onDark />
            </Link>
            <nav className="flex items-center gap-2 sm:gap-4">
              <Link
                href="/store"
                className="hidden sm:inline-flex items-center min-h-11 px-3 text-sm font-semibold text-white/90 hover:text-white transition-colors"
              >
                Etalase Promo
              </Link>
              <Link
                href="/login"
                className="min-h-[44px] px-5 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white text-sm font-bold inline-flex items-center justify-center transition-colors"
              >
                Masuk Gudang
              </Link>
            </nav>
          </header>

          <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-14 lg:py-16 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#f4c430]">
                <span className="w-6 h-px bg-[#f4c430]" aria-hidden="true" />
                Katalog Hemat Harian · Sesi WIB
              </div>
              <ClipReveal>
                <h1 className="font-bold text-white tracking-[-0.035em] leading-[1.02] text-[clamp(2.35rem,5.6vw,4.35rem)]">
                  Belanja harian, harga yang lebih ramah.
                </h1>
              </ClipReveal>
              <p className="text-base sm:text-lg text-white/85 max-w-xl leading-relaxed">
                Kebutuhan rumah, makanan kemasan, dan minuman pilihan dengan potongan nyata. Klaim online, ambil cepat di kasir.
              </p>
              <div className="pt-2 space-y-3">
                <Link
                  href="/store"
                  className="group min-h-[48px] px-7 rounded-full bg-[#f5c542] hover:bg-[#eab308] text-[#16241e] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.98]"
                >
                  Lihat Promo
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <p className="text-xs font-medium text-white/70">
                  Tanpa akun · Bayar langsung di kasir
                </p>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroSessionCard activeSkuCount={activeSkuCount} totalUnits={totalUnits} session={session} />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="relative z-10 h-6 bg-gradient-to-b from-transparent to-[#f4efe6]"
          />
        </section>

        <section className="bg-[#fcfbf9] border-y border-[rgb(17_34_26/0.08)]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
            <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[rgb(17_34_26/0.08)]">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#c2643a]">Cara belanja</p>
                <h2 className="mt-2.5 font-bold tracking-[-0.03em] leading-[1.02] text-[clamp(1.9rem,4.6vw,3rem)]">
                  Tiga langkah, tanpa antre panjang.
                </h2>
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#55665e]">
                01 &mdash; 03 · Alur O2O
              </p>
            </ScrollReveal>

            <ol className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[rgb(17_34_26/0.08)]">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="py-7 md:py-8 md:px-6 first:md:pl-0 last:md:pr-0"
                >
                  <ScrollReveal delay={index * 0.09}>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-4xl font-semibold text-[#11221a]/25 tabular-nums">
                        0{index + 1}
                      </span>
                      <span className="w-10 h-10 rounded-full border border-[rgb(17_34_26/0.1)] bg-[#f4efe6] flex items-center justify-center">
                        <step.icon className="w-5 h-5 text-[#066839]" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-6 text-xl font-bold">{step.title}</h3>
                    <p className="mt-2 text-sm sm:text-base text-[#55665e] leading-relaxed">{step.body}</p>
                  </ScrollReveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-22">
          <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-8 border-b border-[rgb(17_34_26/0.08)]">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#066839]">Etalase Kurasi</p>
              <h2 className="mt-2 font-bold tracking-[-0.035em] leading-[1.02] text-[clamp(2rem,5.2vw,3.5rem)]">
                Temukan hemat harianmu.
              </h2>
            </div>
            <Link href="/store" className="pos-btn-primary inline-flex items-center justify-center gap-2 px-6 text-sm shrink-0">
              Buka Etalase
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </ScrollReveal>

          {featured.length > 0 ? (
            <ul className="mt-10 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {featured.map((item, index) => (
                <li key={item.id} className="h-full">
                  <ScrollReveal delay={index * 0.08} className="lift h-full bg-[#fcfbf9] rounded-[18px] border border-[rgb(17_34_26/0.09)] overflow-hidden flex flex-col">
                    <div className="relative aspect-[4/3] overflow-hidden border-b border-[rgb(17_34_26/0.06)]">
                      <ProductVisual name={item.name} category={item.category} />
                      <span className="absolute top-3 left-3 rounded-md bg-[#c2643a] text-[#fcfbf9] text-xs font-bold px-2.5 py-1 tabular-nums">
                        -{item.discountPct}%
                      </span>
                    </div>
                    <div className="p-4 flex flex-col flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#55665e]">
                        {CATEGORY_LABELS[item.category]}
                      </p>
                      <h3 className="mt-1.5 font-bold leading-snug line-clamp-2">{item.name}</h3>
                      <div className="mt-auto pt-4 flex items-end justify-between gap-2">
                        <div>
                          <p className="text-xs text-[#55665e] opacity-55 line-through tabular-nums">{rupiah(item.originalPrice)}</p>
                          <p className="text-xl font-extrabold text-[#11221a] tabular-nums">{rupiah(item.finalPrice)}</p>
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

        <section className="relative overflow-hidden bg-[#11221a] text-[#fcfbf9] border-t border-[rgb(17_34_26/0.12)]">
          <p
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 whitespace-nowrap text-center font-display font-bold leading-none tracking-[-0.05em] text-[clamp(5rem,18vw,15rem)] text-[#fcfbf9]/[0.05]"
          >
            STOKITA
          </p>
          <div className="relative w-full max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-22 grid md:grid-cols-2 gap-8 items-end">
            <ScrollReveal>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#e3936e]">
                Sorotan sesi hari ini
              </p>
              <h2 className="mt-3 font-bold tracking-[-0.03em] leading-[1.02] text-[clamp(2rem,5vw,3.5rem)]">
                {topDiscount > 0 ? `Hemat sampai ${topDiscount}% hari ini.` : "Promo baru setiap hari."}
              </h2>
            </ScrollReveal>
            <ScrollReveal delay={0.1} className="md:justify-self-end space-y-5">
              <p className="text-[#fcfbf9]/75 max-w-sm leading-relaxed">
                {activeSkuCount > 0
                  ? `${activeSkuCount} produk ritel dengan total ${totalUnits} unit siap diklaim. Stok terbatas, siapa cepat dia dapat.`
                  : "Etalase diperbarui setiap hari dengan produk pilihan dari rak toko."}
              </p>
              <Link
                href="/store"
                className="inline-flex items-center gap-2 min-h-11 px-6 rounded-full bg-[#f5c542] text-[#16241e] text-sm font-extrabold hover:bg-[#eab308] transition-colors"
              >
                Lihat Promo
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </ScrollReveal>
          </div>
        </section>

        <footer className="border-t border-[rgb(17_34_26/0.08)] bg-[#f4efe6]">
          <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-7 flex flex-col sm:flex-row gap-3 justify-between text-sm text-[#55665e]">
            <p>Stokita Retail · Waktu Indonesia Barat</p>
            <Link href="/login" className="hover:text-[#11221a] font-semibold transition-colors">
              Area staf
            </Link>
          </div>
        </footer>
      </main>
    </IntroSplitLoader>
  );
}
