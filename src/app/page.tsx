import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, ShoppingBag } from "lucide-react";
import { StokitaLogo } from "@/components/StokitaLogo";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f1f1ed] text-[#17201f] flex flex-col">
      <header className="bg-white border-b border-[#dcdcd6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center">
            <StokitaLogo size="md" />
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/login" className="pos-btn-outline px-4 flex items-center text-xs sm:text-sm">
              Login Staf
            </Link>
            <Link href="/store" className="pos-btn-primary px-4 flex items-center text-xs sm:text-sm">
              Lihat Promo
            </Link>
          </div>
        </div>
      </header>

      <section className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <span className="inline-block px-3 py-1 rounded bg-[#e3f1ef] text-[#0b6b66] text-xs font-bold">
            Diskon Dinamis · Sesi 16:00 WIB
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#17201f] tracking-tight leading-tight">
            Diskon otomatis untuk stok near-expiry toko Anda.
          </h1>
          <p className="text-sm sm:text-base text-[#566260] leading-relaxed max-w-xl">
            Atur batas diskon, tinjau rekomendasi harian bersama pemilik toko, dan jual paket hemat langsung ke pembeli melalui satu katalog cepat.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href="/store"
              className="pos-btn-teal px-6 inline-flex items-center justify-center gap-2 text-sm"
            >
              <ShoppingBag className="w-4 h-4" />
              Buka Katalog Pembeli
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="pos-btn-outline px-6 inline-flex items-center justify-center text-sm"
            >
              Dashboard Admin &amp; Staf
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 grid gap-3">
          <div className="pos-card-teal p-5">
            <Clock className="w-5 h-5 mb-2 text-[#ffc94a]" />
            <h2 className="font-bold text-base">Harga Turun Sesuai Sisa Hari</h2>
            <p className="text-xs text-white/85 mt-1">
              Barang mendekati kedaluwarsa otomatis masuk daftar diskon, yang lewat tanggal langsung ditarik.
            </p>
          </div>
          <div className="pos-card p-5">
            <ShieldCheck className="w-5 h-5 mb-2 text-[#0b6b66]" />
            <h2 className="font-bold text-base text-[#17201f]">Batas Minimum Aman</h2>
            <p className="text-xs text-[#566260] mt-1">
              Harga akhir dijaga di atas HPP kecuali disetujui eksplisit oleh bos lewat tautan bertoken SHA-256.
            </p>
          </div>
          <div className="pos-card p-5 overflow-hidden">
            <img
              src="/images/hero-bakery.jpg"
              alt="Produk roti dan pastry segar Stokita"
              className="w-full h-36 object-cover rounded-lg"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
