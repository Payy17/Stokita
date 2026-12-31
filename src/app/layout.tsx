import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Stokita — Belanja Hemat Harian",
  description: "Etalase promo toko ritel: kebutuhan harian, makanan kemasan, minuman, dan produk rumah dengan harga hemat.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${fraunces.variable}`}>
      <body className="min-h-screen antialiased bg-[#f4efe6] text-[#1c1815]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
