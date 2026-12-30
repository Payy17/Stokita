import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { getStaffSession } from "@/auth";
import { LoginForm } from "@/components/LoginForm";
import { StokitaLogo } from "@/components/StokitaLogo";

const LOGIN_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&q=85";

export default async function LoginPage() {
  const session = await getStaffSession();
  if (session) redirect("/dashboard");

  const defaultEmail = process.env.STAFF_EMAIL || "staf@stokita.demo";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#063835] flex flex-col">
      <img
        src={LOGIN_IMAGE}
        alt="Rak produk segar Stokita"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#042422]/90 via-[#08514d]/78 to-[#042422]/88"
      />

      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 h-20 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center">
          <StokitaLogo size="md" onDark />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Beranda
        </Link>
      </header>

      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 sm:px-10 py-8 grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        <section className="hidden lg:block lg:col-span-6 text-white space-y-6 max-w-lg">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#ffc94a]">
            Ruang Operasional Toko
          </p>
          <h1 className="text-4xl xl:text-[46px] font-extrabold leading-[1.08] tracking-tight">
            Kelola stok near-expiry lebih cepat dan terukur.
          </h1>
          <p className="text-sm text-white/80 leading-relaxed max-w-md">
            Satu ruang kerja untuk memindai batch harian, menyetujui diskon bersama bos, dan menayangkan promo serentak ke etalase pembeli.
          </p>
          <div className="pt-2 space-y-3 text-sm text-white/90">
            <p className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/12 backdrop-blur flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#ffc94a]" />
              </span>
              Rekomendasi &amp; revisi diskon via Stokita AI.
            </p>
            <p className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/12 backdrop-blur flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#ffc94a]" />
              </span>
              Persetujuan bos 1 klik via token SHA-256.
            </p>
            <p className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/12 backdrop-blur flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4 text-[#ffc94a]" />
              </span>
              Tayang otomatis di etalase pukul 16:00 WIB.
            </p>
          </div>
        </section>

        <section className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="w-full max-w-md rounded-3xl bg-white/90 backdrop-blur-xl border border-white/40 shadow-[0_24px_60px_-20px_rgba(4,36,34,0.65)] p-7 sm:p-9 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-3xl font-extrabold text-[#17201f] tracking-tight">
                Masuk Gudang
              </h2>
              <p className="text-sm text-[#566260]">
                Gunakan akun staf atau uji cepat dengan akun demo.
              </p>
            </div>

            <LoginForm defaultEmail={defaultEmail} />

            <p className="text-xs text-[#566260] leading-relaxed pt-3 border-t border-[#17201f]/10">
              Uji alur Boss tanpa Gmail asli lewat{" "}
              <strong className="text-[#17201f]">Logs → Preview Email → Buka Review Bos</strong>.
            </p>

            <p className="text-center text-xs text-[#566260]">
              Pembeli publik?{" "}
              <Link href="/store" className="font-bold text-[#0b6b66] hover:underline">
                Buka Etalase Promo
              </Link>
            </p>
          </div>
        </section>
      </div>

      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 py-5 flex items-center justify-between text-xs text-white/65">
        <span>Stokita v3.0 · F&amp;B &amp; Retail</span>
        <span>Gemini 3.5 Flash-Lite · Region sin1</span>
      </footer>
    </main>
  );
}
