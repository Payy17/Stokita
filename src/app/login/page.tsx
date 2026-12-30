import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { getStaffSession } from "@/auth";
import { LoginForm } from "@/components/LoginForm";
import { StokitaLogo } from "@/components/StokitaLogo";

const LOGIN_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80";

export default async function LoginPage() {
  const session = await getStaffSession();
  if (session) redirect("/dashboard");

  const defaultEmail = process.env.STAFF_EMAIL || "staf@stokita.demo";

  return (
    <main className="min-h-screen bg-[#f1f1ed] grid lg:grid-cols-12">
      <section className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 overflow-hidden bg-[#08514d] text-white">
        <img
          src={LOGIN_IMAGE}
          alt="Rak stok ritel Stokita"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#062f2c]/95 via-[#0b6b66]/85 to-[#062f2c]/90"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center">
            <StokitaLogo size="md" onDark />
          </Link>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#ffc94a]">
            Ruang Operasional Toko
          </p>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight">
            Kelola stok near-expiry lebih cepat dan terukur.
          </h1>
          <div className="space-y-3 text-sm text-white/90">
            <p className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-[#ffc94a] shrink-0" />
              Rekomendasi diskon otomatis oleh Stokita AI.
            </p>
            <p className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-[#ffc94a] shrink-0" />
              Persetujuan bos 1 klik via tautan token SHA-256.
            </p>
            <p className="flex items-center gap-3">
              <Timer className="w-4 h-4 text-[#ffc94a] shrink-0" />
              Tayang serentak di etalase pembeli pukul 16:00 WIB.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/65">
          Stokita Retail · Asia/Jakarta (WIB)
        </p>
      </section>

      <section className="lg:col-span-6 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-md pos-card p-6 sm:p-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#566260] hover:text-[#17201f] mb-6"
          >
            <ChevronLeft className="w-4 h-4" />
            Kembali ke Beranda
          </Link>

          <div className="mb-6">
            <div className="lg:hidden mb-4">
              <StokitaLogo size="md" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#17201f] tracking-tight">
              Masuk Staf &amp; Gudang
            </h2>
            <p className="text-xs sm:text-sm text-[#566260] mt-1">
              Gunakan akun operasional untuk memantau stok dan promo harian.
            </p>
          </div>

          <LoginForm defaultEmail={defaultEmail} />

          <div className="mt-6 p-3.5 rounded-xl bg-[#e3f1ef] text-xs text-[#0b6b66] space-y-1">
            <p className="font-bold">Mode Uji Coba Juri (Tanpa Hambatan)</p>
            <p>
              Karyawan: klik tombol <strong>Masuk sebagai Akun Demo (1-Klik)</strong> di atas ({defaultEmail}).
            </p>
            <p>
              Boss: buka menu <strong>Logs → Preview Email</strong> lalu klik <strong>Buka Review Bos</strong> (tidak perlu akses Gmail asli).
            </p>
          </div>

          <p className="mt-5 text-center text-xs text-[#566260]">
            Pembeli publik?{" "}
            <Link href="/store" className="font-bold text-[#0b6b66] hover:underline">
              Buka Etalase Promo
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
