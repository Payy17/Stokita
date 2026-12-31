"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { resolveSessionDisplay } from "@/lib/wib";

export function HeroSessionCard({
  activeSkuCount,
  totalUnits,
  session,
}: {
  activeSkuCount: number;
  totalUnits: number;
  session: { releaseAt: string; endsAt: string } | null;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const info = resolveSessionDisplay(session, nowMs);

  return (
    <div className="bg-white/95 backdrop-blur-sm text-[#1c1b18] rounded-3xl p-5 sm:p-6 border border-black/[0.07] shadow-[0_24px_60px_-20px_rgba(22,44,34,0.18)]">
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-black/[0.06]">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#5c584f]">
          Ringkasan Sesi Hari Ini
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#162c22] shrink-0">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${
              info.state === "LIVE" ? "bg-[#066839] animate-pulse" : "bg-[#b84a24]"
            }`}
          />
          {info.badge}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-[#5c584f]">{info.countdownLabel}</p>
        <p
          className="text-[clamp(2.1rem,6vw,2.9rem)] font-extrabold text-[#1c1b18] leading-none tracking-tight mt-1 tabular-nums"
          suppressHydrationWarning
        >
          {info.countdownText}
        </p>
        <p className="text-xs text-[#5c584f] mt-1.5 tabular-nums">
          Pengambilan: {info.windowText}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-black/[0.06]">
        <div className="pr-3 border-r border-black/[0.06]">
          <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6d685e]">
            Produk Promo
          </dt>
          <dd className="text-2xl font-extrabold text-[#1c1b18] mt-1 tabular-nums">
            {activeSkuCount} <span className="text-xs font-bold text-[#6d685e]">SKU</span>
          </dd>
        </div>
        <div className="pl-1">
          <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6d685e]">
            Unit Tersedia
          </dt>
          <dd className="text-2xl font-extrabold text-[#066839] mt-1 tabular-nums">
            {totalUnits} <span className="text-xs font-bold text-[#6d685e]">pcs</span>
          </dd>
        </div>
      </dl>

      <Link
        href="/store"
        className="mt-5 w-full min-h-[46px] px-5 rounded-full bg-[#162c22] hover:bg-[#066839] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
      >
        Buka Etalase Promo
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
