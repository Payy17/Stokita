import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { getStaffSession } from "@/auth";
import { LoginForm } from "@/components/LoginForm";
import { StokitaLogo } from "@/components/StokitaLogo";

const LOGIN_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=80";

export default async function LoginPage() {
  const session = await getStaffSession();
  if (session) redirect("/dashboard");

  const defaultEmail = process.env.STAFF_EMAIL || "staf@stokita.demo";

  return (
    <main className="min-h-screen bg-white grid lg:grid-cols-12">
      <section className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-12 overflow-hidden bg-[#063835] text-white">
        <img
          src={LOGIN_IMAGE}
          alt="Rak produk segar Stokita"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#042422] via-[#08514d]/80 to-[#063835]/75"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center">
            <StokitaLogo size="md" onDark />
          </Link>
          <span className="text-[11px] font-semibold tracking-wider uppercase text-white/70">
            Operasional WIB
          </span>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg my-auto py-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#ffc94a]">
            Ruang Operasional Toko
          </p>
          <h1 className="text-4xl xl:text-[44px] font-extrabold leading-[1.08] tracking-tight">
            Kelola stok near-expiry lebih cepat dan terukur.
          </h1>
          <p className="text-sm text-white/80 leading-relaxed max-w-md">
            Satu ruang kerja untuk memindai batch harian, menyetujui diskon bersama bos, dan menayangkan promo serentak ke etalase pembeli.
          </p>
          <div className="pt-2 space-y-3 text-sm text-white/90">
            <p className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#ffc94a]" />
              </span>
              Rekomendasi &amp; revisi diskon via Stokita AI.
            </p>
            <p className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#ffc94a]" />
              </span>
              Persetujuan bos 1 klik via token SHA-256.
            </p>
            <p className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4 text-[#ffc94a]" />
              </span>
              Tayang otomatis di etalase pukul 16:00 WIB.
            </p>
          </div>
        </div>

        <div className="relative z-10 pt-6 border-t border-white/15 flex items-center justify-between text-xs text-white/70">
          <span>Stokita v3.0 · F&amp;B &amp; Retail</span>
          <span>Gemini 3.5 Flash-Lite · Region sin1</span>
        </div>
      </section>

      <section className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#566260] hover:text-[#17201f] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Kembali ke Beranda
          </Link>
          <div className="lg:hidden">
            <StokitaLogo size="sm" />
          </div>
        </div>

        <div className="w-full max-w-sm mx-auto my-auto py-8 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-3xl font-extrabold text-[#17201f] tracking-tight">
              Masuk Gudang
            </h2>
            <p className="text-sm text-[#566260]">
              Gunakan akun staf atau uji cepat dengan akun demo.
            </p>
          </div>

          <LoginForm defaultEmail={defaultEmail} />

          <p className="text-xs text-[#566260] leading-relaxed pt-2 border-t border-[#ecece8]">
            Uji alur Boss tanpa Gmail asli melalui menu{" "}
            <strong className="text-[#17201f]">Logs → Preview Email → Buka Review Bos</strong>{" "}
            setelah masuk.
          </p>
        </div>

        <div className="text-center lg:text-left text-xs text-[#566260]">
          Pembeli publik?{" "}
          <Link href="/store" className="font-bold text-[#0b6b66] hover:underline">
            Buka Etalase Promo
          </Link>
        </div>
      </section>
    </main>
  );
}
