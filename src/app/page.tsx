import Link from "next/link";
import { ArrowRight, Mail, ShoppingBag } from "lucide-react";
import { HeroSessionCard } from "@/components/HeroSessionCard";
import { MiniCoin3D, MiniFlame3D, StockBox3D } from "@/components/RetailArt";
import { StokitaLogo } from "@/components/StokitaLogo";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&q=85";

async function loadHeroMetrics(): Promise<{ activeSkuCount: number; totalUnits: number }> {
  try {
    const activeDraft = await prisma.promoDraft.findFirst({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      include: { items: { where: { selected: true, stockLeft: { gt: 0 } } } },
    });
    if (!activeDraft) return { activeSkuCount: 0, totalUnits: 0 };
    return {
      activeSkuCount: activeDraft.items.length,
      totalUnits: activeDraft.items.reduce((sum, item) => sum + item.stockLeft, 0),
    };
  } catch {
    return { activeSkuCount: 0, totalUnits: 0 };
  }
}

export default async function HomePage() {
  const { activeSkuCount, totalUnits } = await loadHeroMetrics();

  return (
    <main className="min-h-screen bg-[#f1f1ed] text-[#17201f] overflow-x-hidden">
      <section className="relative min-h-[82vh] flex flex-col justify-between overflow-hidden bg-[#08514d]">
        <img
          src={HERO_IMAGE}
          alt="Rak produk segar dan stok harian Stokita"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#062f2c] via-[#0b6b66]/75 to-[#062f2c]/55"
        />

        <header className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <StokitaLogo size="md" onDark />
          </Link>
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg bg-white/15 backdrop-blur border border-white/25 text-white text-xs font-bold hover:bg-white/25 transition-colors inline-flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5" />
            Masuk Gudang
          </Link>
        </header>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-14 pt-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#ffc94a]">
              Sesi Flash Sale 16:00 WIB
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.08]">
              Selamatkan stok ritel sebelum kedaluwarsa.
            </h1>
            <p className="text-sm sm:text-base text-white/85 max-w-xl leading-relaxed">
              Temukan kebutuhan harian, makanan kemasan, minuman, dan produk rumah berkualitas dengan harga hemat langsung dari rak toko kami. Pesan tanpa login, ambil cepat di kasir.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/store"
                className="pos-btn-primary px-7 inline-flex items-center justify-center gap-2 text-sm transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <ShoppingBag className="w-4 h-4" />
                Lihat Promo
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="px-7 min-h-[44px] rounded-lg bg-white/15 backdrop-blur border border-white/30 text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-white/25 transition-colors"
              >
                Masuk Operasional
              </Link>
            </div>
            <p className="text-xs font-semibold text-white/75 pt-1">
              Diskon hingga 70% · Pesan tanpa login · Verifikasi cepat di kasir
            </p>
          </div>

          <div className="lg:col-span-5">
            <HeroSessionCard activeSkuCount={activeSkuCount} totalUnits={totalUnits} />
          </div>
        </div>
      </section>

      <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-16">
        <div className="text-center max-w-lg mx-auto mb-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#0b6b66]">
            Kenapa Stokita
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#17201f] mt-1.5">
            Hemat harian yang rapi dan terpercaya
          </h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-5">
          <div className="pos-card p-6 transition-transform hover:-translate-y-1">
            <div className="w-14 h-14 rounded-xl bg-[#e3f1ef] flex items-center justify-center mb-4">
              <StockBox3D className="w-10 h-10" />
            </div>
            <h3 className="font-extrabold text-[#17201f] text-base">Pindai Batch Cerdas</h3>
            <p className="text-xs sm:text-sm text-[#566260] mt-1.5 leading-relaxed">
              Evaluasi sisa hari WIB dan laju jual harian secara otomatis dengan lock idempotency.
            </p>
          </div>

          <div className="pos-card p-6 transition-transform hover:-translate-y-1">
            <div className="w-14 h-14 rounded-xl bg-[#fff4d6] flex items-center justify-center mb-4">
              <MiniCoin3D className="w-10 h-10" />
            </div>
            <h3 className="font-extrabold text-[#17201f] text-base">Guardrail HPP &amp; Bos</h3>
            <p className="text-xs sm:text-sm text-[#566260] mt-1.5 leading-relaxed">
              Batas aman di atas HPP, butuh persetujuan bos lewat tautan bertoken SHA-256 sekali pakai.
            </p>
          </div>

          <div className="pos-card p-6 transition-transform hover:-translate-y-1">
            <div className="w-14 h-14 rounded-xl bg-[#fce8e6] flex items-center justify-center mb-4">
              <MiniFlame3D className="w-10 h-10" />
            </div>
            <h3 className="font-extrabold text-[#17201f] text-base">Anti-Oversell Atomik</h3>
            <p className="text-xs sm:text-sm text-[#566260] mt-1.5 leading-relaxed">
              Transaksi bersyarat saat sesi 16:00 WIB dengan kode klaim unik untuk ambil cepat di kasir.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
