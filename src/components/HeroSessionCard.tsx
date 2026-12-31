"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

function getFlashCountdown() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = Number(part.value);
  }
  const nowSec = ((map.hour || 0) % 24) * 3600 + (map.minute || 0) * 60 + (map.second || 0);
  const openSec = 16 * 3600;
  const closeSec = 21 * 3600;

  let label = "Sesi aktif, berakhir dalam";
  let diff = closeSec - nowSec;
  let active = true;

  if (nowSec < openSec) {
    label = "Sesi 16:00 WIB dibuka dalam";
    diff = openSec - nowSec;
    active = false;
  } else if (nowSec >= closeSec) {
    label = "Sesi besok 16:00 WIB dalam";
    diff = 86400 - nowSec + openSec;
    active = false;
  }

  const hh = String(Math.floor(diff / 3600)).padStart(2, "0");
  const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
  const ss = String(diff % 60).padStart(2, "0");
  return { label, time: `${hh}:${mm}:${ss}`, active };
}

export function HeroSessionCard({
  activeSkuCount,
  totalUnits,
}: {
  activeSkuCount: number;
  totalUnits: number;
}) {
  const [countdown, setCountdown] = useState(getFlashCountdown);

  useEffect(() => {
    setCountdown(getFlashCountdown());
    const timer = setInterval(() => setCountdown(getFlashCountdown()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-[#fcfbf9] text-[#11221a] rounded-[18px] p-5 sm:p-6 border border-[rgb(28_24_21/0.09)] shadow-[0_24px_50px_-30px_rgb(28_24_21/0.45)]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#55665e]">Ringkasan Sesi Hari Ini</p>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#11221a]">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${countdown.active ? "bg-[#066839] animate-pulse" : "bg-[#dfb15b]"}`}
          />
          {countdown.active ? "Sedang berlangsung" : "Segera dibuka"}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-sm text-[#55665e]">{countdown.label}</p>
        <p className="text-[clamp(2.25rem,8vw,3rem)] font-bold leading-none tracking-tight mt-1 tabular-nums" suppressHydrationWarning>
          {countdown.time}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 mt-5 pt-5 border-t border-[rgb(28_24_21/0.09)]">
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
