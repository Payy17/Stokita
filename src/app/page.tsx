import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { RevealBlock } from "@/components/MotionPrimitives";
import { StokitaLogo } from "@/components/StokitaLogo";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=85";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white text-[#141e16] overflow-x-hidden flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center">
          <StokitaLogo size="md" />
        </Link>
        <div className="flex items-center gap-2.5">
          <Link
            href="/login"
            className="px-4 py-2 rounded-full bg-[#ecf5ee] text-[#1b6a2e] text-xs sm:text-sm font-bold hover:bg-[#dcece0] transition-colors"
          >
            Masuk Gudang
          </Link>
        </div>
      </header>

      <section className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-16 grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        <RevealBlock className="lg:col-span-6 space-y-6 text-center lg:text-left">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#1b6a2e]">
            Stokita Retail · Sesi 16:00 WIB
          </p>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#141e16] tracking-tight leading-[1.1]">
            Belanja Hemat Produk Ritel Dekat Kedaluwarsa.
          </h1>
          <p className="text-sm sm:text-base text-[#526056] max-w-lg mx-auto lg:mx-0 leading-relaxed">
            Susu segar, snack, sembako, dan kebutuhan rumah tangga berkualitas dengan potongan hingga 70%. Pesan tanpa login, ambil cepat di kasir.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start pt-1">
            <Link
              href="/store"
              className="clay-btn-primary px-8 py-3.5 rounded-full font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <ShoppingBag className="w-4 h-4" />
              Mulai Belanja
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="px-8 py-3.5 rounded-full border border-[#d7e7da] bg-white text-[#1b6a2e] font-bold text-sm inline-flex items-center justify-center hover:bg-[#f6f9f6] transition-colors"
            >
              Masuk Operasional
            </Link>
          </div>
          <p className="text-xs font-semibold text-[#64746a]">
            Diskon s.d. 70% · Stok real-time · Ambil pakai kode klaim
          </p>
        </RevealBlock>

        <RevealBlock delay={0.1} className="lg:col-span-6 flex justify-center">
          <div className="relative w-72 h-72 sm:w-96 sm:h-96 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-[#ecf5ee] border border-[#dcece0]" />
            <div className="relative w-60 h-60 sm:w-80 sm:h-80 rounded-full overflow-hidden shadow-xl border-4 border-white">
              <img
                src={HERO_IMAGE}
                alt="Produk segar Stokita Retail"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute top-6 right-2 sm:right-4 w-14 h-14 rounded-full bg-[#f5d042] text-[#141e16] shadow-md flex flex-col items-center justify-center leading-none">
              <span className="text-[10px] font-bold">Up to</span>
              <span className="text-sm font-extrabold">70%</span>
            </div>
            <div className="absolute bottom-6 left-0 sm:left-2 kupa-card rounded-2xl px-4 py-2.5 flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-[#ecf5ee] text-[#1b6a2e] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
              <div className="text-left">
                <p className="text-[10px] font-bold text-[#64746a] uppercase">Flash Sale</p>
                <p className="text-xs font-extrabold text-[#141e16]">16:00 WIB</p>
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      <section className="bg-[#f6f9f6] border-t border-[#e6ece7] py-14 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto grid sm:grid-cols-3 gap-5">
          <div className="kupa-card rounded-2xl p-6 space-y-2.5">
            <span className="w-11 h-11 rounded-2xl bg-[#ecf5ee] text-[#1b6a2e] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </span>
            <h2 className="font-extrabold text-[#141e16] text-base">Diskon Cerdas Otomatis</h2>
            <p className="text-xs sm:text-sm text-[#526056] leading-relaxed">
              Potongan harga disesuaikan sisa hari simpan dan laju jual harian agar stok cepat habis.
            </p>
          </div>
          <div className="kupa-card rounded-2xl p-6 space-y-2.5">
            <span className="w-11 h-11 rounded-2xl bg-[#fef3c7] text-[#854d0e] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h2 className="font-extrabold text-[#141e16] text-base">Persetujuan Aman Bos</h2>
            <p className="text-xs sm:text-sm text-[#526056] leading-relaxed">
              Harga dijaga tetap aman di atas HPP kecuali disetujui lewat tautan bertoken SHA-256.
            </p>
          </div>
          <div className="kupa-card rounded-2xl p-6 space-y-2.5">
            <span className="w-11 h-11 rounded-2xl bg-[#ecf5ee] text-[#1b6a2e] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </span>
            <h2 className="font-extrabold text-[#141e16] text-base">Ambil Cepat di Kasir</h2>
            <p className="text-xs sm:text-sm text-[#526056] leading-relaxed">
              Pesan tanpa login, simpan kode klaim digital, lalu verifikasi instan di meja kasir.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
