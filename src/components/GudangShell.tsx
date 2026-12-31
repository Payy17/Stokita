"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckSquare,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { AgentChatPanel } from "@/components/AgentChatPanel";
import { NotificationBell } from "@/components/NotificationBell";
import { StokitaLogo } from "@/components/StokitaLogo";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/inventory", label: "Produk", icon: Package },
  { href: "/agent", label: "Aturan Diskon", icon: SlidersHorizontal },
  { href: "/approvals", label: "Approvals", icon: CheckSquare },
  { href: "/pos-verify", label: "POS Verify", icon: QrCode },
  { href: "/logs", label: "Logs", icon: ClipboardList },
];

export function GudangShell({
  userEmail,
  userName,
  children,
}: {
  userEmail: string;
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wibClock, setWibClock] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const dateStr = new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(now);
      const timeStr = new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
        .format(now)
        .replace(/\./g, ":");
      setWibClock(`${dateStr}, ${timeStr} WIB`);
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f4efe6] text-[#1c1815] flex flex-col md:flex-row">
      <aside className="hidden md:flex md:w-60 md:flex-col md:sticky md:top-0 md:h-screen md:overflow-y-auto bg-white border-r border-[#e4dccf] shrink-0">
        <div className="h-16 px-4 flex items-center border-b border-[#e4dccf]">
          <Link href="/dashboard" className="flex items-center">
            <StokitaLogo size="md" />
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-sm transition-colors ${
                  active
                    ? "bg-[#dfb15b] text-[#1c1815] font-bold"
                    : "text-[#6b625a] font-medium hover:bg-[#f4efe6] hover:text-[#1c1815]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-3 mt-3 border-t border-[#e4dccf]">
            <Link
              href="/store"
              className="flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-sm font-semibold text-[#b85d34] border border-[#b85d34]/30 hover:bg-[#f6e7dc] transition-colors"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              Katalog Pembeli
            </Link>
          </div>
        </nav>

        <div className="p-3 border-t border-[#e4dccf] space-y-2.5">
          <div className="px-1">
            <p className="text-xs font-bold text-[#1c1815] truncate">{userName}</p>
            <p className="text-[11px] text-[#6b625a] truncate">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 min-h-[44px] rounded-lg border border-[#b3261e]/40 text-xs font-bold text-[#b3261e] hover:bg-[#fce8e6] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      <header className="md:hidden sticky top-0 z-30 h-14 bg-white border-b border-[#e4dccf] px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[#1c1815] hover:bg-[#f4efe6]"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>
        <StokitaLogo size="sm" />
        <div className="flex items-center gap-2">
          <NotificationBell />
          <Link
            href="/store"
            className="px-3 min-h-[36px] flex items-center rounded-lg border border-[#b85d34] text-[#b85d34] text-xs font-bold"
          >
            Katalog
          </Link>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <button
            type="button"
            aria-label="Tutup menu"
            className="fixed inset-0 bg-[#1c1815]/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw] bg-white flex flex-col h-full border-r border-[#e4dccf]">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[#e4dccf]">
              <StokitaLogo size="sm" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[#f4efe6]"
                aria-label="Tutup"
              >
                <X className="w-5 h-5 text-[#1c1815]" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-sm ${
                      active
                        ? "bg-[#dfb15b] text-[#1c1815] font-bold"
                        : "text-[#6b625a] font-medium hover:bg-[#f4efe6]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/store"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-sm font-semibold text-[#b85d34] border border-[#b85d34]/30 mt-2"
              >
                <ShoppingBag className="w-4 h-4" />
                Katalog Pembeli
              </Link>
            </nav>
            <div className="p-3 border-t border-[#e4dccf] space-y-2">
              <p className="text-xs font-bold text-[#1c1815] truncate">{userName}</p>
              <p className="text-[11px] text-[#6b625a] truncate">{userEmail}</p>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-[#b3261e]/40 text-xs font-bold text-[#b3261e]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="hidden md:flex h-14 px-6 items-center justify-end gap-3 border-b border-[#e4dccf] bg-white/80">
          <span className="text-xs font-semibold text-[#6b625a] tabular-nums">
            {wibClock || "Asia/Jakarta (WIB)"}
          </span>
          <NotificationBell />
        </div>
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
      <AgentChatPanel />
    </div>
  );
}
