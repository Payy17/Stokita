"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Bell, Package, ScanSearch, ShoppingBag, X } from "lucide-react";

interface NotificationEntry {
  id: string;
  kind: "order" | "stock" | "reminder" | "draft";
  title: string;
  detail: string;
  createdAt: string;
}

interface NotificationPayload {
  urgentCount: number;
  orderCount: number;
  items: NotificationEntry[];
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [payload, setPayload] = useState<NotificationPayload>({
    urgentCount: 0,
    orderCount: 0,
    items: [],
  });

  const loadNotifications = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as NotificationPayload;
      setPayload(data);
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") loadNotifications();
    }, 20000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  const badgeCount = payload.urgentCount + payload.orderCount;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadNotifications();
        }}
        aria-label="Notifikasi dan reminder"
        className="relative min-w-[40px] min-h-[40px] rounded-lg border border-[#dce3de] bg-white flex items-center justify-center text-[#11221a] hover:border-[#066839] cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {badgeCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#b3261e] text-white text-[10px] font-bold flex items-center justify-center">
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] pos-card shadow-lg z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-[#dce3de] bg-[#fcfbf9] flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#11221a]">
                Notifikasi &amp; Reminder
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded hover:bg-[#f5f3ee] cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-3.5 h-3.5 text-[#55665e]" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#e8ede9]">
              {payload.items.length === 0 ? (
                <p className="p-6 text-xs text-[#55665e] text-center">Belum ada notifikasi baru.</p>
              ) : (
                payload.items.map((item) => {
                  const Icon =
                    item.kind === "order"
                      ? ShoppingBag
                      : item.kind === "stock"
                        ? Package
                        : item.kind === "reminder"
                          ? AlertTriangle
                          : ScanSearch;
                  const tone =
                    item.kind === "reminder"
                      ? "bg-[#fce8e6] text-[#b3261e]"
                      : item.kind === "order"
                        ? "bg-[#e6f2ec] text-[#066839]"
                        : item.kind === "stock"
                          ? "bg-[#f8ecd6] text-[#11221a]"
                          : "bg-[#f5f3ee] text-[#55665e]";
                  return (
                    <div key={item.id} className="px-4 py-3 flex items-start gap-3">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${tone}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#11221a] leading-snug">{item.title}</p>
                        <p className="text-[11px] text-[#55665e] mt-0.5 break-words">{item.detail}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
