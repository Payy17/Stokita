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
    <div className="bg-[#fcfbf9] text-[#11221a] rounded-[18px] p-5 border border-[rgb(17_34_26/0.1)] shadow-[0_20px_44px_-28px_rgb(17_34_26/0.4)]">
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[rgb(17_34_26/0.08)]">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#55665e]">
          Ringkasan Sesi Hari Ini
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#11221a]">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${info.state === "LIVE" ? "bg-[#066839] animate-pulse" : "bg-[#c2643a]"}`}
          />
          {info.badge}
        </span>
      </div>

      <div className="mt-3.5">
        <p className="text-xs font-medium text-[#55665e]">{info.countdownLabel}</p>
        <p
          className="text-[clamp(2rem,6vw,2.75rem)] font-bold leading-none tracking-tight mt-1 tabular-nums"
          suppressHydrationWarning
        >
          {info.countdownText}
        </p>
        <p className="text-xs text-[#55665e] mt-1.5 tabular-nums">Pengambilan: {info.windowText}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-[rgb(17_34_26/0.08)]">
        <div className="pr-3 border-r border-[rgb(17_34_26/0.08)]">
          <dt className="text-[11px] uppercase tracking-wider font-semibold text-[#55665e]">Produk promo</dt>
          <dd className="text-2xl font-bold mt-0.5 tabular-nums">{activeSkuCount} SKU</dd>
        </div>
        <div className="pl-1">
          <dt className="text-[11px] uppercase tracking-wider font-semibold text-[#55665e]">Unit tersedia</dt>
          <dd className="text-2xl font-bold mt-0.5 tabular-nums text-[#066839]">{totalUnits} pcs</dd>
        </div>
      </dl>

      <Link href="/store" className="mt-4 w-full pos-btn-primary inline-flex items-center justify-center gap-2 text-sm">
        Buka Etalase Promo
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
