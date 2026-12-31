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
    <div className="bg-[#fcfbf9] text-[#11221a] rounded-[18px] p-5 sm:p-6 border border-[rgb(17_34_26/0.09)] shadow-[0_24px_50px_-30px_rgb(17_34_26/0.45)]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#55665e]">Ringkasan Sesi Hari Ini</p>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#11221a]">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${info.state === "LIVE" ? "bg-[#066839] animate-pulse" : "bg-[#dfb15b]"}`}
          />
          {info.badge}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-sm text-[#55665e]">{info.countdownLabel}</p>
        <p
          className="text-[clamp(2.25rem,8vw,3rem)] font-bold leading-none tracking-tight mt-1 tabular-nums"
          suppressHydrationWarning
        >
          {info.countdownText}
        </p>
        <p className="text-xs text-[#55665e] mt-1.5">Pengambilan: {info.windowText}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 mt-5 pt-5 border-t border-[rgb(17_34_26/0.09)]">
        <div>
          <dt className="text-xs text-[#55665e]">Produk promo</dt>
          <dd className="text-2xl font-bold mt-0.5 tabular-nums">{activeSkuCount} SKU</dd>
        </div>
        <div>
          <dt className="text-xs text-[#55665e]">Unit tersedia</dt>
          <dd className="text-2xl font-bold mt-0.5 tabular-nums text-[#066839]">{totalUnits} pcs</dd>
        </div>
      </dl>

      <Link href="/store" className="mt-5 w-full pos-btn-primary inline-flex items-center justify-center gap-2 text-sm">
        Buka Etalase Promo
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
