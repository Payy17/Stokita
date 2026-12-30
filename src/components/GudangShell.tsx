"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckSquare,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/inventory", label: "Inventaris", shortLabel: "Stok", icon: Package },
  { href: "/agent", label: "Ruang Agen AI", shortLabel: "Agen", icon: Sparkles },
  { href: "/approvals", label: "Approvals", shortLabel: "Review", icon: CheckSquare },
  { href: "/pos-verify", label: "POS Verify", shortLabel: "Kasir", icon: QrCode },
  { href: "/logs", label: "Logs & Preview", shortLabel: "Logs", icon: ClipboardList },
];

const MOBILE_TABS = NAV_ITEMS.slice(0, 5);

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

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bakery-mesh flex">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-white/85 backdrop-blur-md border-r border-emerald-100/80 shadow-[4px_0_24px_-12px_rgba(6,78,59,0.08)] shrink-0">
        <div className="h-20 px-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl clay-btn-primary font-extrabold flex items-center justify-center text-lg">
            S
          </div>
          <div>
            <p className="font-extrabold leading-none text-sm text-[#064e3b]">Stokita Gudang</p>
            <p className="text-[11px] font-medium text-[#374151] mt-1">Bakery v3.0</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                  active
                    ? "clay-btn-deep text-white"
                    : "text-[#374151] hover:bg-[#ecfdf5] hover:text-[#064e3b]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-emerald-100">
            <Link
              href="/store"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold clay-pill-butter transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              Etalase Publik
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t border-emerald-100 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl clay-pill-mint font-extrabold text-sm flex items-center justify-center shrink-0">
              {userName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#064e3b] truncate">{userName}</p>
              <p className="text-[11px] text-[#374151] truncate">{userEmail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-2xl bg-[#ffedd5] hover:bg-[#fed7aa] text-xs font-bold text-[#9a3412] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-label="Tutup menu"
              className="fixed inset-0 bg-[#064e3b]/30 backdrop-blur-[2px]"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="relative z-10 w-72 max-w-[82vw] bg-[#fffdf8] flex flex-col h-full shadow-2xl"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-emerald-100">
                <span className="font-extrabold text-sm text-[#064e3b]">Stokita Bakery</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 rounded-xl hover:bg-[#ecfdf5]"
                >
                  <X className="w-5 h-5 text-[#064e3b]" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold ${
                        active ? "clay-btn-deep text-white" : "text-[#374151] hover:bg-[#ecfdf5]"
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
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold clay-pill-butter mt-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Etalase Publik
                </Link>
              </nav>
              <div className="p-4 border-t border-emerald-100 space-y-2.5">
                <p className="text-xs font-bold text-[#064e3b] truncate">{userName}</p>
                <p className="text-[11px] text-[#374151] truncate">{userEmail}</p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl bg-[#ffedd5] text-xs font-bold text-[#9a3412]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-[#fffdf8]/90 backdrop-blur-md border-b border-emerald-100/80 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2 -ml-2 rounded-xl text-[#064e3b] hover:bg-[#ecfdf5]"
            aria-label="Buka navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-extrabold text-sm text-[#064e3b]">Stokita Bakery</span>
          <Link href="/store" className="text-xs font-bold clay-pill-butter px-3 py-1.5 rounded-full">
            Store
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>

        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-emerald-100 grid grid-cols-5 h-16 px-1">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors ${
                  active ? "text-[#059669]" : "text-[#6b7280]"
                }`}
              >
                <div className={`p-1.5 rounded-xl transition-colors ${active ? "clay-pill-mint" : ""}`}>
                  <Icon className="w-4 h-4" />
                </div>
                {item.shortLabel}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
