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
  const nowSec = (map.hour || 0) * 3600 + (map.minute || 0) * 60 + (map.second || 0);
  const openSec = 16 * 3600;
  const closeSec = 21 * 3600;

  let label = "Sesi 16:00 WIB aktif, berakhir dalam";
  let diff = closeSec - nowSec;
  let active = true;

  if (nowSec < openSec) {
    label = "Menuju pembukaan sesi 16:00 WIB";
    diff = openSec - nowSec;
    active = false;
  } else if (nowSec >= closeSec) {
    label = "Menuju sesi 16:00 WIB besok";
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
  const [countdown, setCountdown] = useState<{ label: string; time: string; active: boolean }>({
    label: "Sesi Flash Sale 16:00 WIB",
    time: "--:--:--",
    active: false,
  });

  useEffect(() => {
    setCountdown(getFlashCountdown());
    const timer = setInterval(() => setCountdown(getFlashCountdown()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-white text-[#17201f] rounded-2xl p-6 border border-[#dcdcd6] shadow-xl">
      <div className="flex items-center justify-between pb-4 border-b border-[#ecece8]">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0b6b66]">
            Ringkasan Sesi Hari Ini
          </p>
          <p className="text-xs text-[#566260] mt-0.5">Toko Utama · WIB</p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
            countdown.active ? "bg-[#e3f1ef] text-[#0b6b66]" : "bg-[#fff4d6] text-[#17201f]"
          }`}
        >
          {countdown.active ? "Aktif" : "Segera"}
        </span>
      </div>

      <div className="mt-4 p-4 rounded-xl bg-[#0b6b66] text-white">
        <p className="text-xs text-white/80">{countdown.label}</p>
        <p className="text-3xl font-extrabold font-mono tracking-tight mt-1 tabular-nums">
          {countdown.time}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-4">
        <div className="p-3.5 rounded-xl bg-[#f1f1ed] border border-[#dcdcd6]">
          <p className="text-xs text-[#566260] font-semibold">SKU Promo Aktif</p>
          <p className="text-2xl font-extrabold text-[#17201f] mt-1 tabular-nums">{activeSkuCount}</p>
        </div>
        <div className="p-3.5 rounded-xl bg-[#f1f1ed] border border-[#dcdcd6]">
          <p className="text-xs text-[#566260] font-semibold">Unit Tersedia</p>
          <p className="text-2xl font-extrabold text-[#0b6b66] mt-1 tabular-nums">{totalUnits} pcs</p>
        </div>
      </div>

      <Link
        href="/store"
        className="mt-5 w-full pos-btn-teal inline-flex items-center justify-center gap-2 text-sm"
      >
        <span>Buka Etalase Promo</span>
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
