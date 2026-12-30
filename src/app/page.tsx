import Link from "next/link";
import { ArrowRight, Mail, ShoppingBag } from "lucide-react";
import { MiniCoin3D, MiniFlame3D, RescueBag3D, StockBox3D } from "@/components/BakeryArt";
import { FloatingArt, RevealBlock } from "@/components/MotionPrimitives";

const HERO_IMAGE = "/images/hero-bakery.jpg";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#fffdf8] overflow-x-hidden">
      <section className="relative min-h-[82vh] flex flex-col justify-between overflow-hidden bg-[#064e3b]">
        <img
          src={HERO_IMAGE}
          alt="Roti dan pastry segar Stokita Bakery"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#042f24] via-[#064e3b]/65 to-[#042f24]/45"
        />

        <header className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-white">
            <div className="w-9 h-9 rounded-2xl clay-btn-primary flex items-center justify-center font-extrabold text-base">
              S
            </div>
            <div>
              <p className="font-extrabold leading-none text-sm">Stokita Bakery</p>
              <p className="text-[11px] text-emerald-100 mt-0.5">Rescue Fresh F&amp;B</p>
            </div>
          </Link>
          <Link
            href="/login"
            className="px-4 py-2 rounded-full bg-white/15 backdrop-blur border border-white/25 text-white text-xs font-bold hover:bg-white/25 transition-colors inline-flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5" />
            Masuk Gudang
          </Link>
        </header>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-14 pt-12 grid lg:grid-cols-12 gap-8 items-end">
          <RevealBlock className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full clay-pill-butter text-xs font-extrabold">
              Sesi Flash Sale 16:00 WIB
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.08]">
              Selamatkan roti hangat sebelum kedaluwarsa.
            </h1>
            <p className="text-sm sm:text-base text-emerald-50/90 max-w-xl leading-relaxed">
              Nikmati croissant, sourdough, kue basah, dan minuman segar dengan harga hemat langsung dari toko kami. Pesan tanpa login, ambil cepat di kasir.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/store"
                className="clay-btn-primary px-7 py-3.5 rounded-full font-bold text-sm inline-flex items-center justify-center gap-2 transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
              >
                <ShoppingBag className="w-4 h-4" />
                Lihat Promo
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="px-7 py-3.5 rounded-full bg-white/15 backdrop-blur border border-white/30 text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-white/25 transition-colors"
              >
                Masuk Operasional
              </Link>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.12} className="hidden lg:flex lg:col-span-5 justify-end">
            <FloatingArt amplitude={8} duration={4.4}>
              <RescueBag3D className="w-64 h-64 drop-shadow-2xl" />
            </FloatingArt>
          </RevealBlock>
        </div>
      </section>

      <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <div className="text-center max-w-lg mx-auto mb-10">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#059669]">
            Kenapa Stokita Bakery
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#064e3b] mt-1">
            Hemat harian yang rapi dan terpercaya
          </h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-5">
          <RevealBlock delay={0.05}>
            <div className="clay-card rounded-3xl p-6 h-full transition-transform hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-[#ecfdf5] flex items-center justify-center mb-4">
                <StockBox3D className="w-10 h-10" />
              </div>
              <h3 className="font-extrabold text-[#064e3b] text-base">Pindai Batch Cerdas</h3>
              <p className="text-xs sm:text-sm text-[#374151] mt-1.5 leading-relaxed">
                Evaluasi sisa hari WIB dan laju jual harian secara otomatis dengan lock idempotency.
              </p>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.12}>
            <div className="clay-card rounded-3xl p-6 h-full transition-transform hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-[#fef3c7] flex items-center justify-center mb-4">
                <MiniCoin3D className="w-10 h-10" />
              </div>
              <h3 className="font-extrabold text-[#064e3b] text-base">Guardrail HPP &amp; Bos</h3>
              <p className="text-xs sm:text-sm text-[#374151] mt-1.5 leading-relaxed">
                Hard stop HTTP 422 bila harga di bawah HPP, butuh persetujuan bos via token SHA-256.
              </p>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.19}>
            <div className="clay-card rounded-3xl p-6 h-full transition-transform hover:-translate-y-1">
              <div className="w-14 h-14 rounded-2xl bg-[#ffedd5] flex items-center justify-center mb-4">
                <MiniFlame3D className="w-10 h-10" />
              </div>
              <h3 className="font-extrabold text-[#064e3b] text-base">Anti-Oversell Atomik</h3>
              <p className="text-xs sm:text-sm text-[#374151] mt-1.5 leading-relaxed">
                Transaksi bersyarat saat sesi 16:00 WIB dengan claimCode unik untuk ambil cepat di kasir.
              </p>
            </div>
          </RevealBlock>
        </div>
      </section>
    </main>
  );
}
