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
    <div className="bg-white text-[#191815] rounded-2xl p-5 border border-black/[0.08] shadow-[0_20px_48px_-24px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-black/[0.07]">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#4b4842]">
          Ringkasan Sesi Hari Ini
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#152a20] shrink-0">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${
              info.state === "LIVE" ? "bg-[#066839] animate-pulse" : "bg-[#b84a24]"
            }`}
          />
          {info.badge}
        </span>
      </div>

      <div className="mt-3.5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#4b4842]">{info.countdownLabel}</p>
          <p
            className="text-[clamp(1.9rem,5vw,2.55rem)] font-extrabold text-[#191815] leading-none tracking-tight mt-1 tabular-nums"
            suppressHydrationWarning
          >
            {info.countdownText}
          </p>
        </div>
        <p className="text-xs font-medium text-[#4b4842] tabular-nums pb-0.5">
          {info.windowText}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 mt-4 pt-3.5 border-t border-black/[0.07]">
        <div className="pr-3 border-r border-black/[0.07]">
          <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e5a52]">
            Produk Promo
          </dt>
          <dd className="text-xl sm:text-2xl font-extrabold text-[#191815] mt-0.5 tabular-nums">
            {activeSkuCount} <span className="text-xs font-bold text-[#5e5a52]">SKU</span>
          </dd>
        </div>
        <div className="pl-1">
          <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5e5a52]">
            Unit Tersedia
          </dt>
          <dd className="text-xl sm:text-2xl font-extrabold text-[#066839] mt-0.5 tabular-nums">
            {totalUnits} <span className="text-xs font-bold text-[#5e5a52]">pcs</span>
          </dd>
        </div>
      </dl>

      <Link
        href="/store"
        className="mt-4 w-full min-h-[44px] px-5 rounded-full bg-[#152a20] hover:bg-[#066839] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
      >
        Buka Etalase Promo
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
