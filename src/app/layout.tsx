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

const INTRO_BOOT_SCRIPT = `(function(){try{if(location.pathname!=="/")return;var r=new URLSearchParams(location.search).get("replay")==="1";var p=sessionStorage.getItem("stokita_intro_played")==="1";var m=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;if((!p||r)&&!m){document.documentElement.dataset.introPending="1";}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased bg-[#f5f3ee] text-[#11221a]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
