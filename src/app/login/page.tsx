import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getStaffSession } from "@/auth";
import { LoginForm } from "@/components/LoginForm";
import { AmbientBlobs, RevealBlock } from "@/components/MotionPrimitives";

export default async function LoginPage() {
  const session = await getStaffSession();
  if (session) redirect("/dashboard");

  const defaultEmail = process.env.STAFF_EMAIL || "staf@stokita.demo";

  return (
    <main className="relative min-h-screen flex items-center justify-center p-4">
      <AmbientBlobs />
      <RevealBlock className="w-full max-w-md clay-card rounded-3xl p-6 sm:p-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#374151] hover:text-[#064e3b] mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          Beranda
        </Link>

        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl clay-btn-primary flex items-center justify-center font-extrabold text-2xl mx-auto mb-3">
            S
          </div>
          <h1 className="text-2xl font-extrabold text-[#064e3b] tracking-tight">Halo, Staf Bakery</h1>
          <p className="text-xs text-[#374151] mt-1">Masuk ke ruang operasional Stokita Gudang</p>
        </div>

        <LoginForm defaultEmail={defaultEmail} />

        <div className="mt-5 p-3.5 rounded-2xl clay-pill-mint text-xs space-y-1">
          <p className="font-bold">Akun Demo Penjurian</p>
          <p>Email: <span className="font-mono font-semibold">{defaultEmail}</span></p>
          <p>Review bos dibuka via tautan token dari Approvals / Logs.</p>
        </div>

        <p className="mt-5 text-center text-xs text-[#374151]">
          Pembeli publik?{" "}
          <Link href="/store" className="font-bold text-[#059669] hover:underline">
            Buka Etalase Promo
          </Link>
        </p>
      </RevealBlock>
    </main>
  );
}
