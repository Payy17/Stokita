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
    <main className="min-h-screen bg-[#f1f1ed] flex items-center justify-center p-4">
      <div className="w-full max-w-md pos-card p-6 sm:p-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#566260] hover:text-[#17201f] mb-5"
        >
          <ChevronLeft className="w-4 h-4" />
          Kembali
        </Link>

        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <StokitaLogo size="lg" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#17201f]">Login Operasional</h1>
          <p className="text-xs text-[#566260] mt-1">Masuk sebagai admin/staf untuk mengelola stok dan diskon</p>
        </div>

        <LoginForm defaultEmail={defaultEmail} />

        <div className="mt-5 p-3.5 rounded-lg bg-[#e3f1ef] text-xs text-[#0b6b66] space-y-1">
          <p className="font-bold">Akun Demo Penjurian</p>
          <p>Email: <span className="font-mono font-semibold">{defaultEmail}</span></p>
          <p>Boss mereview draf lewat tautan bertoken dari menu Approvals / Logs.</p>
        </div>

        <p className="mt-5 text-center text-xs text-[#566260]">
          Pembeli publik?{" "}
          <Link href="/store" className="font-bold text-[#0b6b66] hover:underline">
            Buka Katalog Promo
          </Link>
        </p>
      </div>
    </main>
  );
}
