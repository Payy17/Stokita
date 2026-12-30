import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getStaffSession } from "@/auth";
import { LoginForm } from "@/components/LoginForm";
import { StokitaLogo } from "@/components/StokitaLogo";

export default async function LoginPage() {
  const session = await getStaffSession();
  if (session) redirect("/dashboard");

  const defaultEmail = process.env.STAFF_EMAIL || "staf@stokita.demo";

  return (
    <main className="min-h-screen bg-[#f6f9f6] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#e6ece7] rounded-3xl p-6 sm:p-8 shadow-[0_14px_34px_-18px_rgba(20,83,35,0.2)]">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#526056] hover:text-[#1b6a2e] mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          Beranda
        </Link>

        <div className="mb-6">
          <div className="mb-4">
            <StokitaLogo size="md" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#141e16] tracking-tight">
            Selamat Datang Kembali
          </h1>
          <p className="text-xs sm:text-sm text-[#526056] mt-1">
            Masuk ke ruang operasional Stokita Retail.
          </p>
        </div>

        <LoginForm defaultEmail={defaultEmail} />

        <div className="mt-5 p-3.5 rounded-2xl bg-[#ecf5ee] text-xs text-[#1b6a2e] space-y-1">
          <p className="font-bold">Akun Demo Operasional</p>
          <p>
            Email: <span className="font-mono font-semibold">{defaultEmail}</span>
          </p>
          <p>Review bos lewat tautan bertoken dari Approvals / Logs.</p>
        </div>

        <p className="mt-5 text-center text-xs text-[#526056]">
          Pembeli publik?{" "}
          <Link href="/store" className="font-bold text-[#1b6a2e] hover:underline">
            Buka Etalase Promo
          </Link>
        </p>
      </div>
    </main>
  );
}
