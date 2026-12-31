import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ShieldCheck, SlidersHorizontal, Timer } from "lucide-react";
import { getStaffSession } from "@/auth";
import { LoginForm } from "@/components/LoginForm";
import { StokitaLogo } from "@/components/StokitaLogo";

export default async function LoginPage() {
  const session = await getStaffSession();
  if (session) redirect("/dashboard");

  const defaultEmail = process.env.STAFF_EMAIL || "staf@stokita.demo";

  return (
    <main className="min-h-screen grid lg:grid-cols-12 bg-[#f5f3ee] text-[#11221a]">
      <section className="hidden lg:flex lg:col-span-5 bg-[#11221a] text-[#fcfbf9] p-10 xl:p-14 flex-col justify-between">
        <Link href="/" aria-label="Beranda Stokita" className="inline-flex items-center w-fit">
          <StokitaLogo size="md" onDark />
        </Link>

        <div className="space-y-6 max-w-md">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#dfb15b]">
            Ruang Operasional Toko
          </p>
          <h1 className="font-display text-4xl xl:text-[44px] font-bold leading-[1.04] tracking-[-0.03em]">
            Kelola stok harian lebih cepat dan terukur.
          </h1>
          <p className="text-sm text-[#fcfbf9]/75 leading-relaxed">
            Satu ruang kerja untuk memindai batch gudang, meninjau persetujuan diskon bersama bos, dan menayangkan promo ke etalase pembeli.
          </p>
          <ul className="pt-2 space-y-3.5 text-sm text-[#fcfbf9]/90">
            <li className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-[#fcfbf9]/10 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4 text-[#dfb15b]" aria-hidden="true" />
              </span>
              Rekomendasi dan revisi harga terukur sesuai sisa hari simpan.
            </li>
            <li className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-[#fcfbf9]/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#dfb15b]" aria-hidden="true" />
              </span>
              Persetujuan pemilik toko satu klik sebelum promo tayang.
            </li>
            <li className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-[#fcfbf9]/10 flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4 text-[#dfb15b]" aria-hidden="true" />
              </span>
              Etalase diperbarui serentak setiap sesi 16:00 WIB.
            </li>
          </ul>
        </div>

        <div className="flex items-center justify-between text-xs text-[#fcfbf9]/55">
          <span>Stokita Retail · WIB</span>
          <span>Operasional Gudang</span>
        </div>
      </section>

      <section className="lg:col-span-7 flex flex-col justify-between p-5 sm:p-10">
        <header className="w-full max-w-md mx-auto lg:max-w-none flex items-center justify-between">
          <Link href="/" className="lg:hidden inline-flex items-center min-h-11">
            <StokitaLogo size="sm" />
          </Link>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 min-h-11 px-3 text-xs font-semibold text-[#55665e] hover:text-[#11221a] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
        </header>

        <div className="w-full max-w-md mx-auto my-8 bg-[#fcfbf9] rounded-[18px] border border-[rgb(28_24_21/0.09)] shadow-[0_16px_40px_-28px_rgb(28_24_21/0.35)] p-6 sm:p-9 space-y-6">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#066839]">
              Akses Staf
            </p>
            <h2 className="font-display text-3xl font-bold text-[#11221a] tracking-[-0.025em]">
              Masuk Gudang
            </h2>
            <p className="text-sm text-[#55665e]">
              Gunakan akun staf atau uji langsung dengan akun demo.
            </p>
          </div>

          <LoginForm defaultEmail={defaultEmail} />

          <p className="text-xs text-[#55665e] leading-relaxed pt-4 border-t border-[rgb(28_24_21/0.09)]">
            Uji alur persetujuan bos lewat{" "}
            <strong className="text-[#11221a]">Logs → Preview Email → Buka Review Bos</strong>.
          </p>

          <p className="text-center text-xs text-[#55665e]">
            Pembeli publik?{" "}
            <Link href="/store" className="font-bold text-[#066839] hover:underline">
              Buka Etalase Promo
            </Link>
          </p>
        </div>

        <p className="text-center lg:text-right text-xs text-[#55665e]">
          Stokita Retail · Asia/Jakarta (WIB)
        </p>
      </section>
    </main>
  );
}
