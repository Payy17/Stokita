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
    <div className="bg-white text-[#11221a] rounded-3xl p-5 sm:p-6 border border-white/60 shadow-2xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#066839]">
            Ringkasan Sesi Hari Ini
          </p>
          <p className="text-xs text-[#55665e] mt-0.5 tabular-nums">
            Pengambilan: {info.windowText}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
            info.state === "LIVE"
              ? "bg-[#e6f2ec] text-[#066839]"
              : "bg-[#f8ecd6] text-[#11221a]"
          }`}
        >
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full ${
              info.state === "LIVE" ? "bg-[#066839] animate-pulse" : "bg-[#c2643a]"
            }`}
          />
          {info.badge}
        </span>
      </div>

      <div className="mt-4 rounded-2xl bg-[#0e382b] text-white p-4 sm:p-5 border border-[#066839]/40">
        <p className="text-xs font-medium text-white/80">{info.countdownLabel}</p>
        <p
          className="text-[clamp(2rem,6vw,2.75rem)] font-extrabold font-mono leading-none tracking-tight mt-1.5 tabular-nums"
          suppressHydrationWarning
        >
          {info.countdownText}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 mt-4">
        <div className="rounded-2xl bg-[#f4f6f4] border border-[rgb(17_34_26/0.07)] p-3.5">
          <dt className="text-[11px] font-semibold text-[#55665e]">Produk Promo</dt>
          <dd className="text-2xl font-extrabold text-[#11221a] mt-1 tabular-nums">
            {activeSkuCount} <span className="text-xs font-bold text-[#55665e]">SKU</span>
          </dd>
        </div>
        <div className="rounded-2xl bg-[#f4f6f4] border border-[rgb(17_34_26/0.07)] p-3.5">
          <dt className="text-[11px] font-semibold text-[#55665e]">Unit Tersedia</dt>
          <dd className="text-2xl font-extrabold text-[#066839] mt-1 tabular-nums">
            {totalUnits} <span className="text-xs font-bold text-[#55665e]">pcs</span>
          </dd>
        </div>
      </dl>

      <Link
        href="/store"
        className="mt-4 w-full min-h-[46px] px-5 rounded-full bg-[#066839] hover:bg-[#054e2b] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
      >
        Buka Etalase Promo
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
