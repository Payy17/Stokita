import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Stokita — Diskon Dinamis & Rescue Stok",
  description: "Platform O2O manajemen stok near-expiry dan diskon dinamis untuk toko ritel dan kebutuhan harian.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen antialiased bg-[#f1f1ed] text-[#17201f]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
